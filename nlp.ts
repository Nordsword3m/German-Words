import { GermanPosTag, matchGermanSentence } from './matchers/de-matchers.ts';
import { matchSpanishSentence, SpanishPosTag } from './matchers/es-matchers.ts';
import { LanguageCode, Noun, LanguageWord, WordType } from './types.ts';
import { filterFalsey, removeEmojis } from './utils.ts';
import { LookupTables } from './wordLookup.ts';

export type Tag = GermanPosTag | SpanishPosTag;

type TagGroup =
  | 'noun'
  | 'adjective'
  | 'adverb'
  | 'verb'
  | 'punctuation'
  | 'nonWord'
  | 'separableParticle';

type LanguageTagGroups = Record<TagGroup, readonly Tag[]>;

const languageTagGroups: Partial<Record<LanguageCode, LanguageTagGroups>> = {
  [LanguageCode.German]: {
    noun: [GermanPosTag.Noun],
    adjective: [GermanPosTag.AttributiveAdjective, GermanPosTag.AdverbialPredicateAdjective],
    adverb: [GermanPosTag.Adverb],
    verb: [
      GermanPosTag.FiniteAuxiliaryVerb,
      GermanPosTag.ImperativeAuxiliaryVerb,
      GermanPosTag.InfinitiveAuxiliaryVerb,
      GermanPosTag.PerfectAuxiliaryVerb,
      GermanPosTag.FiniteModalVerb,
      GermanPosTag.InfinitiveModalVerb,
      GermanPosTag.PerfectModalVerb,
      GermanPosTag.FiniteFullVerb,
      GermanPosTag.ImperativeFullVerb,
      GermanPosTag.InfinitiveFullVerb,
      GermanPosTag.ZuInfinitiveFullVerb,
      GermanPosTag.PerfectFullVerb
    ],
    punctuation: [GermanPosTag.InternalPunct, GermanPosTag.Comma, GermanPosTag.SentenceFinalPunct],
    nonWord: [
      GermanPosTag.InternalPunct,
      GermanPosTag.Comma,
      GermanPosTag.SentenceFinalPunct,
      GermanPosTag.WordRemnant,
      GermanPosTag.NonWord,
      GermanPosTag.Whitespace,
      GermanPosTag.Number
    ],
    separableParticle: [GermanPosTag.SeparableVerbalParticle]
  },
  [LanguageCode.Spanish]: {
    noun: [SpanishPosTag.Noun],
    adjective: [SpanishPosTag.Adjective],
    adverb: [SpanishPosTag.Adverb],
    verb: [SpanishPosTag.Verb, SpanishPosTag.Auxiliary],
    punctuation: [SpanishPosTag.Punctuation],
    nonWord: [
      SpanishPosTag.Punctuation,
      SpanishPosTag.Space,
      SpanishPosTag.Numeral,
      SpanishPosTag.Symbol,
      SpanishPosTag.Other
    ],
    separableParticle: []
  }
};

export const isTagofType = (tag: Tag, lang: LanguageCode, group: TagGroup): boolean => {
  const groups = languageTagGroups[lang];
  return groups ? groups[group].includes(tag) : false;
};

export const isWordTag = (tag: Tag, lang: LanguageCode): boolean => {
  const groups = languageTagGroups[lang];
  return groups ? !groups.nonWord.includes(tag) : false;
};
export enum SpacyCase {
  Nom = 'Nom',
  Acc = 'Acc',
  Dat = 'Dat',
  Gen = 'Gen'
}

export type SpacyToken = {
  text: string;
  case: SpacyCase;
  tag: Tag;
};

export type LanguageMatcher<L extends LanguageCode> = (
  sentence: SpacyToken[],
  lookupTables: LookupTables<L>
) => (LanguageWord<L> | undefined)[];

const languageMatchers: {
  [L in LanguageCode]?: LanguageMatcher<L>;
} = {
  [LanguageCode.German]: matchGermanSentence,
  [LanguageCode.Spanish]: matchSpanishSentence
};

export const matchSentence = <L extends LanguageCode>(
  lang: L,
  sentence: SpacyToken[],
  lookupTables: LookupTables<L>
): (LanguageWord<L> | undefined)[] => {
  const matcher = languageMatchers[lang];
  return matcher ? matcher(sentence, lookupTables) : sentence.map(() => undefined);
};

export class ApiCall {
  baseUrl: string;
  apiAuthKey: string;
  lang: LanguageCode;

  constructor(baseUrl: string, apiAuthKey: string, lang: LanguageCode) {
    this.baseUrl = baseUrl;
    this.apiAuthKey = apiAuthKey;
    this.lang = lang;
  }

  async healthCheck(): Promise<boolean> {
    const url = new URL(this.baseUrl);
    url.searchParams.append('key', this.apiAuthKey);
    url.pathname += 'health';

    return await fetch(url)
      .then(async (response) => {
        if (response.status === 200) {
          return true;
        }
        return false;
      })
      .catch(() => {
        return false;
      });
  }

  async tagSentence(
    sentence: string,
    logger?: (msg: string, data: object | string | number) => void
  ): Promise<SpacyToken[] | undefined> {
    const url = new URL(`${this.baseUrl}/${this.lang}`);
    url.searchParams.append('key', this.apiAuthKey);
    url.searchParams.append('s', removeEmojis(sentence));

    return await fetch(url)
      .then(async (response) => {
        const raw = await response.text();

        try {
          const parsed = JSON.parse(raw) as SpacyToken[];
          logger?.('Tagged sentence', { sentence, parsed });
          return parsed;
        } catch (err) {
          logger?.('Failed to process tagged sentence', {
            sentence,
            raw,
            err: (err as Error).message
          });
          return undefined;
        }
      })
      .catch((err) => {
        logger?.('Failed to tag sentence', { sentence, url, err: (err as Error).message });
        return undefined;
      });
  }

  async tagSentenceBatch(
    sentences: string[],
    batchSize = 1,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    tqdm: any = undefined,
    callback?: (taggedBatch: SpacyToken[][]) => void
  ): Promise<SpacyToken[][]> {
    const taggedSentences: SpacyToken[][] = [];

    const idxs = [
      ...Array(Math.ceil(sentences.length / batchSize))
        .fill(0)
        .map((_, i) => i * batchSize)
    ];

    const itt = tqdm && sentences.length > batchSize ? tqdm(idxs) : idxs;

    for (const i of itt) {
      const url = new URL(`${this.baseUrl}/${this.lang}`);
      url.searchParams.append('key', this.apiAuthKey);

      taggedSentences.push(
        ...(await fetch(url, {
          method: 'POST',
          body: JSON.stringify({
            s: filterFalsey(sentences.slice(i, i + batchSize))
              .map(removeEmojis)
              .map(encodeURIComponent)
          }),
          headers: {
            'Content-Type': 'application/json'
          }
        })
          .then(async (response) => {
            if (!response.ok) {
              throw new Error(`Failed to fetch: ${response.statusText}`);
            }

            return response.json();
          })
          .then((data: SpacyToken[][]) => {
            callback?.(data);
            return data;
          }))
      );
    }

    return filterFalsey(taggedSentences);
  }

  async getWordDataSection(
    section: number,
    version: string
  ): Promise<LanguageWord<LanguageCode.German>[] | undefined> {
    const url = new URL(`${this.baseUrl}/data/${version}/${section}.json`);
    url.searchParams.append('key', this.apiAuthKey);
    return await fetch(url)
      .then(async (response) => {
        if (response.status === 200) {
          const data = await response.json();
          return data as LanguageWord<LanguageCode.German>[];
        }
        return undefined;
      })
      .catch(() => undefined);
  }
}

export const getVocabWords = <L extends LanguageCode>(
  sentence: string,
  caller: ApiCall,
  lookupTables: LookupTables<L>
): Promise<(LanguageWord<L> | undefined)[] | undefined> =>
  caller.tagSentence(sentence).then((tagged) => {
    if (!tagged) return undefined;
    return matchSentence(caller.lang, tagged, lookupTables);
  });

export const getWordId = (word: LanguageWord<LanguageCode.German>) =>
  word.lemma + word.type + (word.type === WordType.Noun ? (word as Noun).gender : '');

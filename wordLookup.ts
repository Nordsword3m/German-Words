import { LanguageCode, LanguageWords, SpanishVerb, Word, WordType } from './types.ts';
import {
  getGermanNounLookups,
  getGermanVerbLookups,
  getGermanAdjectiveLookups
} from './wordLookups/de-wordLookups.ts';
import {
  getSpanishNounLookups,
  getSpanishVerbLookups,
  getSpanishAdjectiveLookups
} from './wordLookups/es-wordLooupks.ts';

export type LookupGetter<L extends LanguageCode, T extends WordType> = (
  word: LanguageWords[L][T]
) => string[];

const placeholderLookup: LookupGetter<LanguageCode, WordType> = (): string[] => [];
const languageLookups: { [L in LanguageCode]: { [T in WordType]: LookupGetter<L, T> } } = {
  [LanguageCode.German]: {
    [WordType.Noun]: getGermanNounLookups,
    [WordType.Verb]: getGermanVerbLookups,
    [WordType.Adjective]: getGermanAdjectiveLookups
  },
  [LanguageCode.Spanish]: {
    [WordType.Noun]: getSpanishNounLookups,
    [WordType.Verb]: getSpanishVerbLookups,
    [WordType.Adjective]: getSpanishAdjectiveLookups
  },
  [LanguageCode.English]: {
    [WordType.Noun]: placeholderLookup,
    [WordType.Verb]: placeholderLookup,
    [WordType.Adjective]: placeholderLookup
  }
};

export type LookupTables<L extends LanguageCode> = {
  [T in WordType]: { [key: string]: LanguageWords[L][T] };
} & { spanishVerbCandidates?: { [key: string]: SpanishVerb[] } };

export const getLookupTables = <L extends LanguageCode>(words: Word[]): LookupTables<L> => {
  const lookupTables: LookupTables<L> = {
    [WordType.Noun]: {},
    [WordType.Verb]: {},
    [WordType.Adjective]: {}
  };

  words.forEach((w) => {
    const lookupGetter = languageLookups[w.language][w.type] as LookupGetter<
      typeof w.language,
      typeof w.type
    >;
    lookupGetter(w as LanguageWords[typeof w.language][typeof w.type]).forEach((r) => {
      const key = r.toLowerCase();
      if (w.language === LanguageCode.Spanish && 'preterite' in w && 'participle' in w) {
        const candidates = (lookupTables.spanishVerbCandidates ??= Object.create(null));
        (candidates[key] ??= []).push(w);
        const existing = lookupTables[WordType.Verb][key];
        if (existing && !existing.reflexive && w.reflexive) return;
      }
      lookupTables[w.type][key] = w as LanguageWords[L][typeof w.type];
    });
  });

  return lookupTables;
};

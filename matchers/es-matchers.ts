import type { SpacyToken } from '../nlp.ts';
import type { LookupTables } from '../wordLookup.ts';
import { WordType } from '../types.ts';
import type { LanguageCode, Word } from '../types.ts';

export enum SpanishPosTag {
  Noun = 'NOUN',
  Verb = 'VERB',
  Auxiliary = 'AUX',
  Adjective = 'ADJ',
  Adverb = 'ADV',
  Pronoun = 'PRON',
  Determiner = 'DET',
  Preposition = 'ADP',
  Conjunction = 'CCONJ',
  SubordinatingConjunction = 'SCONJ',
  Particle = 'PART',
  Interjection = 'INTJ',
  Numeral = 'NUM',
  Punctuation = 'PUNCT',
  Space = 'SPACE',
  ProperNoun = 'PROPN',
  Symbol = 'SYM',
  Other = 'X'
}

export const matchSpanishSentence = (
  sentence: SpacyToken[],
  lookupTables: LookupTables<LanguageCode.Spanish>
): (Word | undefined)[] =>
  sentence.map((token, index) => {
    const word = token.text.toLowerCase();

    switch (token.tag) {
      case SpanishPosTag.Noun:
        return lookupTables[WordType.Noun][word];
      case SpanishPosTag.Verb:
      case SpanishPosTag.Auxiliary: {
        const candidates = lookupTables.spanishVerbCandidates;
        if (!candidates) return lookupTables[WordType.Verb][word];

        const matches = candidates[word];
        const previous = sentence[index - 1];
        const isTenerQue =
          sentence[index + 1]?.text.toLowerCase() === 'que' &&
          matches?.some((verb) => verb.lemma.toLowerCase() === 'tener');
        const nextTag = sentence[index + 1]?.tag;
        const isAuxiliaryConstruction =
          token.tag === SpanishPosTag.Auxiliary &&
          (nextTag === SpanishPosTag.Verb || nextTag === SpanishPosTag.Auxiliary);
        if (previous?.tag === SpanishPosTag.Pronoun && !isTenerQue && !isAuxiliaryConstruction) {
          const combined = `${previous.text.toLowerCase()} ${word}`;
          const reflexive = candidates[combined]?.find((verb) => verb.reflexive);
          if (reflexive) return reflexive;
        }

        const preferred = lookupTables[WordType.Verb][word];
        return (
          (preferred && !preferred.reflexive ? preferred : undefined) ??
          matches?.find(
            (verb) =>
              verb.lemma.toLowerCase() === word ||
              verb.gerund.toLowerCase() === word ||
              Object.values(verb.imperative).some((form) => form.toLowerCase() === word)
          )
        );
      }
      case SpanishPosTag.Adjective:
        return lookupTables[WordType.Adjective][word];
      default:
        return undefined;
    }
  });

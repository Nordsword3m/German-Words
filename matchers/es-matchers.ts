import type { SpacyToken } from '../nlp.ts';
import type { LookupTables } from '../wordLookup.ts';
import { WordType } from '../types.ts';
import type { LanguageCode, LanguageWord } from '../types.ts';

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
): (LanguageWord<LanguageCode.Spanish> | undefined)[] =>
  sentence.map((token, i) => {
    const word = token.text.toLowerCase();

    switch (token.tag) {
      case SpanishPosTag.Noun:
        return lookupTables[WordType.Noun][word];
      case SpanishPosTag.Verb:
      case SpanishPosTag.Auxiliary: {
        const previous = sentence[i - 1]?.text.toLowerCase();

        if (['me', 'te', 'se', 'nos', 'os'].includes(previous)) {
          const pronomial = lookupTables[WordType.Verb][`${previous} ${word}`];
          if (pronomial) return pronomial;
        }

        return lookupTables[WordType.Verb][word];
      }
      case SpanishPosTag.Adjective:
        return lookupTables[WordType.Adjective][word];
      default:
        return undefined;
    }
  });

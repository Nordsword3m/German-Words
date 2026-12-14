import { LanguageCode, WordType, SpanishNoun, SpanishVerb, SpanishAdjective } from '../types.ts';
import { LookupGetter } from '../wordLookup.ts';

export const getSpanishNounLookups: LookupGetter<LanguageCode.Spanish, WordType.Noun> = (
  noun: SpanishNoun
): string[] => {
  return [noun.lemma].filter(Boolean) as string[];
};

export const getSpanishVerbLookups: LookupGetter<LanguageCode.Spanish, WordType.Verb> = (
  verb: SpanishVerb
): string[] => {
  return [verb.lemma].filter(Boolean) as string[];
};

export const getSpanishAdjectiveLookups: LookupGetter<LanguageCode.Spanish, WordType.Adjective> = (
  adjective: SpanishAdjective
): string[] => {
  return [adjective.lemma].filter(Boolean) as string[];
};

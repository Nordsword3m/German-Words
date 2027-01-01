import {
  Case,
  LanguageCode,
  WordType,
  SpanishNoun,
  SpanishVerb,
  SpanishAdjective
} from '../types.ts';
import { LookupGetter } from '../wordLookup.ts';

const collectLookups = (...forms: (string | null | undefined)[]): string[] =>
  Array.from(new Set(forms.filter((form): form is string => Boolean(form))));

export const getSpanishNounLookups: LookupGetter<LanguageCode.Spanish, WordType.Noun> = (
  noun: SpanishNoun
): string[] => {
  const forms = noun.cases[Case.NA];
  return collectLookups(noun.lemma, forms.singular, forms.plural);
};

export const getSpanishVerbLookups: LookupGetter<LanguageCode.Spanish, WordType.Verb> = (
  verb: SpanishVerb
): string[] => {
  const forms = collectLookups(
    verb.lemma,
    verb.impersonalPresent,
    ...Object.values(verb.present ?? {}),
    ...Object.values(verb.preterite ?? {}),
    ...Object.values(verb.imperfect ?? {}),
    ...Object.values(verb.future ?? {}),
    ...Object.values(verb.imperative ?? {})
  );

  if (!verb.pronomial) {
    forms.push(...collectLookups(verb.gerund, verb.participle));
  }
  return forms;
};

export const getSpanishAdjectiveLookups: LookupGetter<LanguageCode.Spanish, WordType.Adjective> = (
  adjective: SpanishAdjective
): string[] => {
  return collectLookups(
    adjective.lemma,
    ...Object.values(adjective.forms[Case.NA]),
    adjective.comparative,
    adjective.superlative,
    adjective.apocopated
  );
};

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
  const forms = [
    verb.lemma,
    ...Object.values(verb.present ?? {}),
    ...Object.values(verb.preterite ?? {}),
    ...Object.values(verb.imperfect ?? {}),
    ...Object.values(verb.future ?? {}),
    ...Object.values(verb.imperative ?? {}),
    verb.gerund,
    verb.participle
  ];
  const reflexiveForms = forms.flatMap((form) => {
    if (!form) {
      return [];
    }

    const [clitic, verbForm, ...remaining] = form.split(' ');
    return remaining.length === 0 && ['me', 'te', 'se', 'nos', 'os'].includes(clitic)
      ? [verbForm]
      : [];
  });

  return collectLookups(...forms, ...reflexiveForms);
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

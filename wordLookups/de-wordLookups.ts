import {
  LanguageCode,
  WordType,
  GermanNoun,
  GermanVerb,
  GermanAdjective,
  Pronoun
} from '../types.ts';
import { LookupGetter } from '../wordLookup.ts';

export const getGermanNounLookups: LookupGetter<LanguageCode.German, WordType.Noun> = (
  noun: GermanNoun
): string[] => {
  return [
    noun.cases.nominative.singular,
    noun.cases.genitive.singular,
    noun.cases.dative.singular,
    noun.cases.accusative.singular,
    noun.cases.nominative.plural,
    noun.cases.genitive.plural,
    noun.cases.dative.plural,
    noun.cases.accusative.plural
  ].filter(Boolean) as string[];
};

const switchSeparable = (form: string) => {
  const sf = form.split(' ');

  if (sf.length === 1) return form;
  return sf[1] + sf[0];
};

export const getGermanVerbLookups: LookupGetter<LanguageCode.German, WordType.Verb> = (
  verb: GermanVerb
): string[] => {
  return [
    ...(verb.present ? Object.values(verb.present).map(switchSeparable) : []),
    ...(verb.simple ? Object.values(verb.simple).map(switchSeparable) : []),
    verb.imperative?.[Pronoun.SecondPersonSingular] ?? null,
    verb.perfect,
    verb.zuinfinitive,
    verb.lemma.replace(/·/, '')
  ].filter(Boolean) as string[];
};

export const getGermanAdjectiveLookups: LookupGetter<LanguageCode.German, WordType.Adjective> = (
  adjective: GermanAdjective
): string[] => {
  return [
    adjective.lemma,

    adjective.strong.accusative.m,
    adjective.strong.dative.m,
    adjective.strong.dative.f,
    adjective.strong.dative.p,
    adjective.strong.genitive.m,
    adjective.strong.genitive.p,
    adjective.strong.nominative.m,
    adjective.strong.nominative.n,
    adjective.strong.nominative.f,
    adjective.strong.nominative.p,

    adjective.mixed.accusative.m,
    adjective.mixed.dative.m,
    adjective.mixed.dative.p,
    adjective.mixed.genitive.p,
    adjective.mixed.nominative.m,
    adjective.mixed.nominative.n,
    adjective.mixed.nominative.f,
    adjective.mixed.nominative.p,

    adjective.weak.accusative.m,
    adjective.weak.dative.m,
    adjective.weak.dative.f,
    adjective.weak.genitive.m,
    adjective.weak.nominative.m
  ].filter(Boolean) as string[];
};

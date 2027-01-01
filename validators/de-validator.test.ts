import { expect, test } from '@jest/globals';
import { GermanVerb, LanguageCode, Pronoun, WordType } from '../types.ts';
import { validateGermanVerb } from './de-validator.ts';

const verb: GermanVerb = {
  lemma: 'machen',
  language: LanguageCode.German,
  type: WordType.Verb,
  translations: { de: [], en: [], es: [] },
  modal: false,
  reflexive: false,
  separable: false,
  superSeparable: false,
  present: { fps: 'mache', sps: 'machst', tps: 'macht', spp: 'macht', tpp: 'machen' },
  simple: { fps: 'machte', sps: 'machtest', tps: 'machte', spp: 'machtet', tpp: 'machten' },
  imperative: { sps: 'mach', spp: 'macht' },
  gerund: 'machend',
  perfect: 'gemacht',
  zuinfinitive: 'zu machen',
  withSein: false
};

test('validates the German conjugation slots without requiring other pronouns', () => {
  expect(() => validateGermanVerb(verb)).not.toThrow();
});

test('rejects a missing German conjugation', () => {
  const present = { ...verb.present };
  delete present[Pronoun.SecondPersonPlural];

  expect(() => validateGermanVerb({ ...verb, present })).toThrow('present.spp');
});

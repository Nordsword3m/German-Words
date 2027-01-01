import { expect, test } from '@jest/globals';
import {
  Gender,
  LanguageCode,
  Pronoun,
  SpanishAdjective,
  SpanishNoun,
  SpanishVerb,
  WordType
} from '../types.ts';
import { validateWords } from '../validation.ts';
import {
  validateSpanishAdjective,
  validateSpanishNoun,
  validateSpanishVerb
} from './es-validators.ts';

const noun: SpanishNoun = {
  lemma: 'casa',
  language: LanguageCode.Spanish,
  type: WordType.Noun,
  translations: { de: [], en: [], es: [] },
  gender: Gender.Feminine,
  cases: { na: { singular: 'casa', plural: 'casas' } }
};

const verb: SpanishVerb = {
  lemma: 'lavarse',
  language: LanguageCode.Spanish,
  type: WordType.Verb,
  translations: { de: [], en: [], es: [] },
  modal: false,
  pronomial: true,
  present: {
    fps: 'me lavo',
    sps: 'te lavas',
    tps: 'se lava',
    fpp: 'nos lavamos',
    spp: 'os laváis',
    tpp: 'se lavan'
  },
  preterite: {
    fps: 'me lavé',
    sps: 'te lavaste',
    tps: 'se lavó',
    fpp: 'nos lavamos',
    spp: 'os lavasteis',
    tpp: 'se lavaron'
  },
  imperfect: {
    fps: 'me lavaba',
    sps: 'te lavabas',
    tps: 'se lavaba',
    fpp: 'nos lavábamos',
    spp: 'os lavabais',
    tpp: 'se lavaban'
  },
  future: {
    fps: 'me lavaré',
    sps: 'te lavarás',
    tps: 'se lavará',
    fpp: 'nos lavaremos',
    spp: 'os lavaréis',
    tpp: 'se lavarán'
  },
  imperative: { sps: 'lávate', spp: 'lavaos' },
  gerund: 'lavando',
  participle: 'lavado'
};

const adjective: SpanishAdjective = {
  lemma: 'bueno',
  language: LanguageCode.Spanish,
  type: WordType.Adjective,
  translations: { de: [], en: [], es: [] },
  invariable: false,
  forms: { na: { m: 'bueno', f: 'buena', p: 'buenos', fp: 'buenas' } },
  comparative: 'mejor',
  superlative: 'buenísimo',
  apocopated: 'buen'
};

test('validates complete Spanish entries through the language dispatcher', () => {
  expect(() => validateWords(LanguageCode.Spanish, [noun, verb, adjective])).not.toThrow();
});

test('rejects a noun with an unknown gender or missing forms', () => {
  expect(() => validateSpanishNoun({ ...noun, gender: null })).toThrow('gender');
  expect(() =>
    validateSpanishNoun({ ...noun, cases: { na: { singular: null, plural: null } } })
  ).toThrow('cases.na.singular');
  expect(() =>
    validateSpanishNoun({ ...noun, cases: { na: { singular: 'casa', plural: null } } })
  ).toThrow('cases.na.plural');
});

test('rejects missing verb conjugations and tables with field-specific errors', () => {
  const present = { ...verb.present };
  delete present[Pronoun.FirstPersonPlural];
  expect(() => validateSpanishVerb({ ...verb, present })).toThrow('present.fpp');

  const partial = { ...verb };
  Reflect.deleteProperty(partial, 'preterite');
  expect(() => validateSpanishVerb(partial)).toThrow('preterite.fps');
});

test('rejects missing verb flags and nonfinite or imperative forms', () => {
  const partial = { ...verb };
  Reflect.deleteProperty(partial, 'pronomial');
  expect(() => validateSpanishVerb(partial)).toThrow('pronomial');
  expect(() => validateSpanishVerb({ ...verb, gerund: '' })).toThrow('gerund');
  expect(() => validateSpanishVerb({ ...verb, participle: '' })).toThrow('participle');
  expect(() =>
    validateSpanishVerb({ ...verb, imperative: { ...verb.imperative, sps: '' } })
  ).toThrow('imperative.sps');
});

test('checks optional verb forms when supplied', () => {
  expect(() => validateSpanishVerb({ ...verb, impersonalPresent: 'hay' })).not.toThrow();
  expect(() => validateSpanishVerb({ ...verb, impersonalPresent: '' })).toThrow(
    'impersonalPresent'
  );
  expect(() =>
    validateSpanishVerb({ ...verb, present: { ...verb.present, fsps: 'se lava!' } })
  ).toThrow('present.fsps');
});

test('rejects invalid Spanish base fields and non-string forms', () => {
  expect(() => validateSpanishNoun({ ...noun, language: LanguageCode.German })).toThrow('language');
  expect(() => validateSpanishNoun({ ...noun, lemma: 'casa!' })).toThrow('lemma');

  const invalid = { ...noun, cases: { na: { ...noun.cases.na } } };
  Reflect.set(invalid.cases.na, 'plural', true);
  expect(() => validateSpanishNoun(invalid)).toThrow('cases.na.plural');
});

test('rejects unexpected fields and malformed shared data', () => {
  const extra = { ...noun, cases: { na: { ...noun.cases.na, genitive: 'casa' } } };
  expect(() => validateSpanishNoun(extra)).toThrow('cases.na.genitive');
  const present = { ...verb.present, unknown: 'lavar' };
  expect(() => validateSpanishVerb({ ...verb, present })).toThrow('present.unknown');
  expect(() => validateSpanishNoun({ ...noun, frequency: -1 })).toThrow('frequency');
  expect(() =>
    validateSpanishNoun({ ...noun, translations: { ...noun.translations, en: ['house!'] } })
  ).toThrow('translations.en.0');

  const invalid = { ...noun };
  Reflect.set(invalid, 'translations', []);
  expect(() => validateSpanishNoun(invalid)).toThrow('translations');
});

test('checks reflexive clitics and spacing without requiring regular conjugations', () => {
  expect(() => validateSpanishVerb({ ...verb, pronomial: false })).toThrow('pronomial');
  expect(() =>
    validateSpanishVerb({ ...verb, present: { ...verb.present, fps: 'te lavo' } })
  ).toThrow('present.fps');
  expect(() =>
    validateSpanishVerb({ ...verb, present: { ...verb.present, fps: 'me  lavo' } })
  ).toThrow('present.fps');
  expect(() =>
    validateSpanishVerb({ ...verb, imperative: { ...verb.imperative, sps: 'lava' } })
  ).toThrow('imperative.sps');
  expect(() =>
    validateSpanishVerb({ ...verb, imperative: { ...verb.imperative, spp: 'lavad' } })
  ).toThrow('imperative.spp');
});

test('requires formal forms to match their third-person conjugations', () => {
  expect(() =>
    validateSpanishVerb({
      ...verb,
      present: { ...verb.present, fsps: 'se lava', fspp: 'se lavan' }
    })
  ).not.toThrow();
  expect(() =>
    validateSpanishVerb({ ...verb, present: { ...verb.present, fsps: 'se lavan' } })
  ).toThrow('present.fsps');
});

test('rejects missing adjective forms and invalid optional forms', () => {
  const partial = { ...adjective };
  Reflect.deleteProperty(partial, 'forms');
  expect(() => validateSpanishAdjective(partial)).toThrow('forms.na.m');
  expect(() =>
    validateSpanishAdjective({
      ...adjective,
      forms: { na: { ...adjective.forms.na, fp: null } }
    })
  ).toThrow('forms.na.fp');
  expect(() => validateSpanishAdjective({ ...adjective, comparative: 'más bueno' })).toThrow(
    'comparative'
  );
  expect(() => validateSpanishAdjective({ ...adjective, superlative: '' })).toThrow('superlative');
  expect(() => validateSpanishAdjective({ ...adjective, apocopated: 'buen!' })).toThrow(
    'apocopated'
  );
});

test('checks adjective lemma and gender-invariable forms', () => {
  expect(() =>
    validateSpanishAdjective({ ...adjective, forms: { na: { ...adjective.forms.na, m: 'malo' } } })
  ).toThrow('forms.na.m');
  expect(() => validateSpanishAdjective({ ...adjective, invariable: true })).toThrow('forms.na.f');

  const invariable: SpanishAdjective = {
    ...adjective,
    lemma: 'azul',
    invariable: true,
    forms: { na: { m: 'azul', f: 'azul', p: 'azules', fp: 'azules' } }
  };
  expect(() => validateSpanishAdjective(invariable)).not.toThrow();
  expect(() =>
    validateSpanishAdjective({
      ...invariable,
      forms: { na: { ...invariable.forms.na, fp: 'azulas' } }
    })
  ).toThrow('forms.na.fp');
});

test('allows optional adjective forms to be absent but not null', () => {
  const withoutComparisons = { ...adjective };
  Reflect.deleteProperty(withoutComparisons, 'comparative');
  Reflect.deleteProperty(withoutComparisons, 'superlative');
  Reflect.deleteProperty(withoutComparisons, 'apocopated');
  expect(() => validateSpanishAdjective(withoutComparisons)).not.toThrow();
  expect(() =>
    validateSpanishAdjective({ ...withoutComparisons, commonNouns: ['casa'] })
  ).not.toThrow();

  Reflect.set(withoutComparisons, 'comparative', null);
  expect(() => validateSpanishAdjective(withoutComparisons)).toThrow('comparative');
  Reflect.set(withoutComparisons, 'commonNouns', ['casa!']);
  Reflect.deleteProperty(withoutComparisons, 'comparative');
  expect(() => validateSpanishAdjective(withoutComparisons)).toThrow('commonNouns.0');
});

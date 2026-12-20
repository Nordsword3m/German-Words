import { expect, test } from '@jest/globals';
import { inspect, isDeepStrictEqual } from 'node:util';
import { SpacyCase } from '../nlp.ts';
import type { SpacyToken } from '../nlp.ts';
import {
  Case,
  GenderedForm,
  LanguageCode,
  Pronoun,
  SimpleForm,
  SpanishAdjective,
  SpanishNoun,
  SpanishVerb,
  Word,
  WordBase,
  WordType
} from '../types.ts';
import { matchSpanishSentence, SpanishPosTag } from './es-matchers.ts';
import { getLookupTables } from '../wordLookup.ts';
import type { LookupTables } from '../wordLookup.ts';

const translations: WordBase['translations'] = {
  [LanguageCode.English]: [],
  [LanguageCode.German]: [],
  [LanguageCode.Spanish]: []
};

const makeNoun = (lemma: string): SpanishNoun => ({
  lemma,
  language: LanguageCode.Spanish,
  type: WordType.Noun,
  translations,
  gender: null,
  cases: {
    [Case.NA]: {
      [SimpleForm.Singular]: lemma,
      [SimpleForm.Plural]: null
    }
  }
});

const makeVerb = (lemma: string): SpanishVerb => ({
  lemma,
  language: LanguageCode.Spanish,
  type: WordType.Verb,
  translations,
  modal: false,
  reflexive: false,
  present: {},
  imperative: {
    [Pronoun.SecondPersonSingular]: '',
    [Pronoun.SecondPersonPlural]: ''
  },
  gerund: '',
  preterite: {},
  imperfect: {},
  future: {},
  participle: ''
});

const makeAdjective = (lemma: string): SpanishAdjective => ({
  lemma,
  language: LanguageCode.Spanish,
  type: WordType.Adjective,
  translations,
  invariable: false,
  forms: {
    [Case.NA]: {
      [GenderedForm.Masculine]: lemma,
      [GenderedForm.Feminine]: lemma,
      [GenderedForm.Plural]: null,
      [GenderedForm.FemininePlural]: null
    }
  }
});

const casa = makeNoun('casa');
const árbol = makeNoun('árbol');
const claroNoun = makeNoun('claro');
const comer = makeVerb('comer');
const ser = makeVerb('ser');
const claroAdjective = makeAdjective('claro');
const rápido = makeAdjective('rápido');

const lookupTablesWithoutInflections: LookupTables<LanguageCode.Spanish> = {
  [WordType.Noun]: {
    casa,
    árbol,
    claro: claroNoun
  },
  [WordType.Verb]: {
    comer,
    ser
  },
  [WordType.Adjective]: {
    claro: claroAdjective,
    rápido
  }
};

const pluralNoun: SpanishNoun = {
  ...makeNoun('casa'),
  cases: {
    [Case.NA]: {
      [SimpleForm.Singular]: 'casa',
      [SimpleForm.Plural]: 'casas'
    }
  }
};
const conjugatedVerb: SpanishVerb = {
  ...makeVerb('comer'),
  present: { [Pronoun.SecondPersonSingular]: 'comes' }
};
const reflexiveVerb: SpanishVerb = {
  ...makeVerb('lavarse'),
  present: { [Pronoun.SecondPersonSingular]: 'te lavas' }
};
const rojo: SpanishAdjective = {
  ...makeAdjective('rojo'),
  invariable: false,
  forms: {
    [Case.NA]: {
      [GenderedForm.Masculine]: 'rojo',
      [GenderedForm.Feminine]: 'roja',
      [GenderedForm.Plural]: 'rojos',
      [GenderedForm.FemininePlural]: 'rojas'
    }
  }
};
const bueno: SpanishAdjective = {
  ...makeAdjective('bueno'),
  invariable: false,
  comparative: 'mejor',
  apocopated: 'buen',
  forms: {
    [Case.NA]: {
      [GenderedForm.Masculine]: 'bueno',
      [GenderedForm.Feminine]: 'buena',
      [GenderedForm.Plural]: 'buenos',
      [GenderedForm.FemininePlural]: 'buenas'
    }
  }
};
const lookupTables: LookupTables<LanguageCode.Spanish> = {
  [WordType.Noun]: {
    ...lookupTablesWithoutInflections[WordType.Noun],
    casas: pluralNoun
  },
  [WordType.Verb]: {
    ...lookupTablesWithoutInflections[WordType.Verb],
    comes: conjugatedVerb,
    lavas: reflexiveVerb
  },
  [WordType.Adjective]: {
    ...lookupTablesWithoutInflections[WordType.Adjective],
    roja: rojo,
    rojos: rojo,
    rojas: rojo,
    mejor: bueno,
    buen: bueno
  }
};

const token = (text: string, tag: SpanishPosTag): SpacyToken => ({
  text,
  tag,
  case: SpacyCase.Nom
});

const cases: {
  name: string;
  sentence: SpacyToken[];
  expected: (Word | undefined)[];
  lookupTables?: LookupTables<LanguageCode.Spanish>;
}[] = [
  {
    name: 'returns an empty result for an empty sentence',
    sentence: [],
    expected: []
  },
  {
    name: 'matches a common noun',
    sentence: [token('casa', SpanishPosTag.Noun)],
    expected: [casa]
  },
  {
    name: 'matches nouns case-insensitively',
    sentence: [token('CASA', SpanishPosTag.Noun)],
    expected: [casa]
  },
  {
    name: 'matches an accented noun case-insensitively',
    sentence: [token('ÁRBOL', SpanishPosTag.Noun)],
    expected: [árbol]
  },
  {
    name: 'does not infer an inflected noun form that is not in the lookup table',
    sentence: [token('casas', SpanishPosTag.Noun)],
    expected: [undefined],
    lookupTables: lookupTablesWithoutInflections
  },
  {
    name: 'matches a verb',
    sentence: [token('comer', SpanishPosTag.Verb)],
    expected: [comer]
  },
  {
    name: 'matches an auxiliary using the verb lookup table',
    sentence: [token('ser', SpanishPosTag.Auxiliary)],
    expected: [ser]
  },
  {
    name: 'does not infer a conjugated verb form absent from the lookup table',
    sentence: [token('come', SpanishPosTag.Verb)],
    expected: [undefined],
    lookupTables: lookupTablesWithoutInflections
  },
  {
    name: 'matches an adjective',
    sentence: [token('rápido', SpanishPosTag.Adjective)],
    expected: [rápido]
  },
  {
    name: 'matches accented adjectives case-insensitively',
    sentence: [token('RÁPIDO', SpanishPosTag.Adjective)],
    expected: [rápido]
  },
  {
    name: 'uses the POS tag to select between identical noun and adjective forms',
    sentence: [token('claro', SpanishPosTag.Noun), token('claro', SpanishPosTag.Adjective)],
    expected: [claroNoun, claroAdjective]
  },
  {
    name: 'leaves proper nouns unmatched instead of treating them as common nouns',
    sentence: [token('Madrid', SpanishPosTag.ProperNoun)],
    expected: [undefined]
  },
  {
    name: 'leaves non-lexical POS tags unmatched',
    sentence: [
      token('y', SpanishPosTag.Conjunction),
      token('que', SpanishPosTag.SubordinatingConjunction),
      token('de', SpanishPosTag.Preposition),
      token('no', SpanishPosTag.Particle),
      token('hoy', SpanishPosTag.Adverb),
      token('él', SpanishPosTag.Pronoun),
      token('el', SpanishPosTag.Determiner),
      token('¡', SpanishPosTag.Punctuation),
      token('ah', SpanishPosTag.Interjection),
      token('3', SpanishPosTag.Numeral),
      token(' ', SpanishPosTag.Space),
      token('$', SpanishPosTag.Symbol),
      token('?', SpanishPosTag.Other)
    ],
    expected: Array(13).fill(undefined)
  },
  {
    name: 'leaves unknown words unmatched without affecting neighboring matches',
    sentence: [
      token('casa', SpanishPosTag.Noun),
      token('desconocido', SpanishPosTag.Noun),
      token('comer', SpanishPosTag.Verb),
      token('extraño', SpanishPosTag.Adjective)
    ],
    expected: [casa, undefined, comer, undefined]
  },
  {
    name: 'returns one result per token in a mixed sentence',
    sentence: [
      token('La', SpanishPosTag.Determiner),
      token('casa', SpanishPosTag.Noun),
      token('es', SpanishPosTag.Auxiliary),
      token('rápido', SpanishPosTag.Adjective),
      token('.', SpanishPosTag.Punctuation)
    ],
    expected: [undefined, casa, undefined, rápido, undefined]
  },
  {
    name: 'does not use a noun lookup for a verb-tagged token',
    sentence: [token('casa', SpanishPosTag.Verb)],
    expected: [undefined]
  },
  {
    name: 'does not use a verb lookup for a noun-tagged token',
    sentence: [token('comer', SpanishPosTag.Noun)],
    expected: [undefined]
  },
  {
    name: 'matches noun plurals present in the lookup table',
    sentence: [token('casas', SpanishPosTag.Noun)],
    expected: [pluralNoun]
  },
  {
    name: 'matches conjugated verbs present in the lookup table',
    sentence: [token('comes', SpanishPosTag.Verb)],
    expected: [conjugatedVerb]
  },
  {
    name: 'matches adjective forms present in the lookup table',
    sentence: [
      token('roja', SpanishPosTag.Adjective),
      token('rojos', SpanishPosTag.Adjective),
      token('rojas', SpanishPosTag.Adjective)
    ],
    expected: [rojo, rojo, rojo]
  },
  {
    name: 'matches comparative and apocopated forms present in the lookup table',
    sentence: [token('mejor', SpanishPosTag.Adjective), token('buen', SpanishPosTag.Adjective)],
    expected: [bueno, bueno]
  },
  {
    name: 'matches a reflexive verb when its clitic is a separate token',
    sentence: [token('te', SpanishPosTag.Pronoun), token('lavas', SpanishPosTag.Verb)],
    expected: [undefined, reflexiveVerb]
  }
];

test.each(cases)('$name', ({ sentence, expected, lookupTables: tables }) => {
  const actual = matchSpanishSentence(sentence, tables ?? lookupTables);

  if (!isDeepStrictEqual(actual, expected)) {
    throw new Error(
      [
        'Matcher output did not match.',
        `Expected full result:\n${inspect(expected, { compact: false, depth: null })}`,
        `Actual full result:\n${inspect(actual, { compact: false, depth: null })}`
      ].join('\n\n')
    );
  }
});

const tener: SpanishVerb = {
  ...makeVerb('tener'),
  present: { [Pronoun.FirstPersonSingular]: 'tengo', [Pronoun.ThirdPersonSingular]: 'tiene' },
  participle: 'tenido'
};
const tenerse: SpanishVerb = {
  ...makeVerb('tenerse'),
  reflexive: true,
  present: {
    [Pronoun.FirstPersonSingular]: 'me tengo',
    [Pronoun.ThirdPersonSingular]: 'se tiene'
  },
  gerund: 'teniéndose',
  participle: 'tenido'
};

test.each([
  ['base first', [tener, tenerse]],
  ['reflexive first', [tenerse, tener]]
])('resolves Spanish verb collisions with %s', (_name, words) => {
  const tables = getLookupTables<LanguageCode.Spanish>(words);

  expect(tables.spanishVerbCandidates?.tiene).toEqual(expect.arrayContaining([tener, tenerse]));
  expect(tables[WordType.Verb].tiene).toBe(tener);
  expect(
    matchSpanishSentence(
      [
        token('tiene', SpanishPosTag.Verb),
        token('SE', SpanishPosTag.Pronoun),
        token('TIENE', SpanishPosTag.Verb),
        token('te', SpanishPosTag.Pronoun),
        token('tiene', SpanishPosTag.Verb),
        token('tenido', SpanishPosTag.Verb),
        token('tenerse', SpanishPosTag.Verb),
        token('teniéndose', SpanishPosTag.Verb),
        token('me', SpanishPosTag.Pronoun),
        token('tengo', SpanishPosTag.Verb),
        token('que', SpanishPosTag.SubordinatingConjunction)
      ],
      tables
    )
  ).toEqual([
    tener,
    undefined,
    tenerse,
    undefined,
    tener,
    tener,
    tenerse,
    tenerse,
    undefined,
    tener,
    undefined
  ]);
});

test('does not match a bare reflexive stem or participle without a base verb', () => {
  const tables = getLookupTables<LanguageCode.Spanish>([tenerse]);

  expect(
    matchSpanishSentence(
      [
        token('tiene', SpanishPosTag.Verb),
        token('tenido', SpanishPosTag.Verb),
        token('se', SpanishPosTag.Pronoun),
        token(',', SpanishPosTag.Punctuation),
        token('tiene', SpanishPosTag.Verb)
      ],
      tables
    )
  ).toEqual([undefined, undefined, undefined, undefined, undefined]);
});

test('preserves the existing last-match preference for non-reflexive verb collisions', () => {
  const secondTener = { ...tener, translations: { ...translations, en: ['have'] } };
  const tables = getLookupTables<LanguageCode.Spanish>([tener, secondTener, tenerse]);

  expect(matchSpanishSentence([token('tiene', SpanishPosTag.Verb)], tables)).toEqual([secondTener]);
});

test('does not attribute a clitic on an auxiliary to the auxiliary reflexive verb', () => {
  const haber: SpanishVerb = {
    ...makeVerb('haber'),
    present: { [Pronoun.FirstPersonSingular]: 'he' }
  };
  const haberse: SpanishVerb = {
    ...makeVerb('haberse'),
    reflexive: true,
    present: { [Pronoun.FirstPersonSingular]: 'me he' }
  };
  const sentence = [
    token('me', SpanishPosTag.Pronoun),
    token('he', SpanishPosTag.Auxiliary),
    token('preguntado', SpanishPosTag.Verb)
  ];

  expect(
    matchSpanishSentence(sentence, getLookupTables<LanguageCode.Spanish>([haber, haberse]))
  ).toEqual([undefined, haber, undefined]);
  expect(matchSpanishSentence(sentence, getLookupTables<LanguageCode.Spanish>([haberse]))).toEqual([
    undefined,
    undefined,
    undefined
  ]);
});

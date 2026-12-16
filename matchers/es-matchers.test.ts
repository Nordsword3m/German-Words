import { test } from '@jest/globals';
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
      [GenderedForm.Plural]: null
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

const lookupTables: LookupTables<LanguageCode.Spanish> = {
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

const token = (text: string, tag: SpanishPosTag): SpacyToken => ({
  text,
  tag,
  case: SpacyCase.Nom
});

const matchedLemmas = (words: (Word | undefined)[]) => words.map((word) => word?.lemma);

const cases: {
  name: string;
  sentence: SpacyToken[];
  expected: (Word | undefined)[];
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
    expected: [undefined]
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
    expected: [undefined]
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
  }
];

test.each(cases)('$name', ({ sentence, expected }) => {
  const actual = matchSpanishSentence(sentence, lookupTables);
  const expectedLemmas = matchedLemmas(expected);
  const actualLemmas = matchedLemmas(actual);

  if (!isDeepStrictEqual(actualLemmas, expectedLemmas)) {
    throw new Error(
      [
        'Matcher output did not match.',
        `Expected full result (lemma per token):\n${inspect(expectedLemmas, { compact: false })}`,
        `Actual full result (lemma per token):\n${inspect(actualLemmas, { compact: false })}`
      ].join('\n\n')
    );
  }
});

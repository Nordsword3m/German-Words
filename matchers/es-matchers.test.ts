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
  LanguageWord,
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
  pronomial: false,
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
  pronomial: true,
  present: {
    [Pronoun.FirstPersonSingular]: 'me lavo',
    [Pronoun.SecondPersonSingular]: 'te lavas',
    [Pronoun.ThirdPersonSingular]: 'se lava',
    [Pronoun.FirstPersonPlural]: 'nos lavamos',
    [Pronoun.SecondPersonPlural]: 'os laváis',
    [Pronoun.ThirdPersonPlural]: 'se lavan'
  }
};
const lavar: SpanishVerb = {
  ...makeVerb('lavar'),
  present: {
    [Pronoun.FirstPersonSingular]: 'lavo',
    [Pronoun.SecondPersonSingular]: 'lavas',
    [Pronoun.ThirdPersonSingular]: 'lava',
    [Pronoun.FirstPersonPlural]: 'lavamos',
    [Pronoun.SecondPersonPlural]: 'laváis',
    [Pronoun.ThirdPersonPlural]: 'lavan'
  }
};
const tener: SpanishVerb = {
  ...makeVerb('tener'),
  present: { [Pronoun.FirstPersonSingular]: 'tengo', [Pronoun.ThirdPersonSingular]: 'tiene' },
  gerund: 'teniendo',
  participle: 'tenido'
};
const tenerse: SpanishVerb = {
  ...makeVerb('tenerse'),
  pronomial: true,
  present: { [Pronoun.FirstPersonSingular]: 'me tengo' },
  gerund: 'teniéndose',
  participle: 'tenido'
};
const haber: SpanishVerb = {
  ...makeVerb('haber'),
  present: { [Pronoun.ThirdPersonSingular]: 'ha' },
  impersonalPresent: 'hay'
};
const verbLookups = getLookupTables<LanguageCode.Spanish>([
  conjugatedVerb,
  lavar,
  reflexiveVerb,
  tener,
  tenerse
]);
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
    ...verbLookups[WordType.Verb],
    ...lookupTablesWithoutInflections[WordType.Verb]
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
  expected: (LanguageWord<LanguageCode.Spanish> | undefined)[];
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
    name: 'matches ordinary and impersonal present forms to haber',
    sentence: [token('ha', SpanishPosTag.Auxiliary), token('hay', SpanishPosTag.Verb)],
    expected: [haber, haber],
    lookupTables: getLookupTables<LanguageCode.Spanish>([haber])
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
  },
  ...[
    ['me', 'lavo'],
    ['se', 'lava'],
    ['nos', 'lavamos'],
    ['os', 'laváis'],
    ['se', 'lavan']
  ].map(([clitic, form]) => ({
    name: `matches the pronominal form ${clitic} ${form}`,
    sentence: [token(clitic, SpanishPosTag.Pronoun), token(form, SpanishPosTag.Verb)],
    expected: [undefined, reflexiveVerb]
  })),
  {
    name: 'matches the non-pronominal form without a clitic',
    sentence: [token('lavas', SpanishPosTag.Verb)],
    expected: [lavar]
  },
  {
    name: 'matches a bare verb instead of its pronominal counterpart',
    sentence: [token('tengo', SpanishPosTag.Verb)],
    expected: [tener]
  },
  {
    name: 'matches a pronominal verb with an adjacent clitic',
    sentence: [token('me', SpanishPosTag.Pronoun), token('tengo', SpanishPosTag.Verb)],
    expected: [undefined, tenerse]
  },
  {
    name: 'does not match the bare form of a pronominal verb on its own',
    sentence: [
      token('tengo', SpanishPosTag.Verb),
      token('me', SpanishPosTag.Pronoun),
      token('tengo', SpanishPosTag.Verb)
    ],
    expected: [undefined, undefined, tenerse],
    lookupTables: getLookupTables<LanguageCode.Spanish>([tenerse])
  },
  {
    name: 'matches a pronominal auxiliary with case-insensitive tokens',
    sentence: [token('ME', SpanishPosTag.Pronoun), token('TENGO', SpanishPosTag.Auxiliary)],
    expected: [undefined, tenerse]
  },
  {
    name: 'falls back to the bare verb when the clitic phrase is not a form',
    sentence: [token('me', SpanishPosTag.Pronoun), token('tiene', SpanishPosTag.Verb)],
    expected: [undefined, tener]
  },
  {
    name: 'ignores a preceding pronoun that is not a clitic',
    sentence: [token('yo', SpanishPosTag.Pronoun), token('tengo', SpanishPosTag.Verb)],
    expected: [undefined, tener]
  },
  {
    name: 'leaves an unknown verb unmatched after a clitic',
    sentence: [token('me', SpanishPosTag.Pronoun), token('desconocido', SpanishPosTag.Verb)],
    expected: [undefined, undefined]
  },
  {
    name: 'matches the pronominal infinitive',
    sentence: [token('tenerse', SpanishPosTag.Verb)],
    expected: [tenerse]
  },
  {
    name: 'matches the non-pronominal gerund',
    sentence: [token('teniendo', SpanishPosTag.Verb)],
    expected: [tener]
  },
  {
    name: 'does not index pronominal gerunds or participles',
    sentence: [token('teniéndose', SpanishPosTag.Verb), token('tenido', SpanishPosTag.Verb)],
    expected: [undefined, undefined],
    lookupTables: getLookupTables<LanguageCode.Spanish>([tenerse])
  },
  {
    name: 'matches a shared participle to the non-pronominal verb',
    sentence: [token('he', SpanishPosTag.Auxiliary), token('tenido', SpanishPosTag.Verb)],
    expected: [undefined, tener]
  },
  {
    name: 'matches a shared participle regardless of verb insertion order',
    sentence: [token('tenido', SpanishPosTag.Verb)],
    expected: [tener],
    lookupTables: getLookupTables<LanguageCode.Spanish>([tenerse, tener])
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

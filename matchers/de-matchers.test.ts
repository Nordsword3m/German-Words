import { test } from '@jest/globals';
import { inspect, isDeepStrictEqual } from 'node:util';
import { SpacyCase } from '../nlp.ts';
import { GermanPosTag, matchGermanSentence } from './de-matchers.ts';
import type { SpacyToken } from '../nlp.ts';
import {
  Case,
  Declension,
  Gender,
  GenderedForm,
  GermanAdjective,
  GermanNoun,
  GermanVerb,
  LanguageCode,
  Pronoun,
  SimpleForm,
  WordBase,
  LanguageWord,
  WordType
} from '../types.ts';
import type { LookupTables } from '../wordLookup.ts';

const translations: WordBase['translations'] = {
  [LanguageCode.English]: [],
  [LanguageCode.German]: [],
  [LanguageCode.Spanish]: []
};

const makeNoun = (lemma: string): GermanNoun => ({
  lemma,
  language: LanguageCode.German,
  type: WordType.Noun,
  translations,
  gender: Gender.Masculine,
  cases: {
    [Case.Nominative]: { [SimpleForm.Singular]: lemma, [SimpleForm.Plural]: null },
    [Case.Accusative]: { [SimpleForm.Singular]: lemma, [SimpleForm.Plural]: null },
    [Case.Dative]: { [SimpleForm.Singular]: lemma, [SimpleForm.Plural]: null },
    [Case.Genitive]: { [SimpleForm.Singular]: lemma, [SimpleForm.Plural]: null }
  },
  noArticle: false,
  singularOnly: false,
  pluralOnly: false
});

const makeVerb = (lemma: string): GermanVerb => ({
  lemma,
  language: LanguageCode.German,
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
  separable: false,
  superSeparable: false,
  simple: {},
  perfect: '',
  zuinfinitive: '',
  withSein: false
});

const makeDeclension = (): Declension<LanguageCode.German> => {
  const forms = {
    [GenderedForm.Masculine]: null,
    [GenderedForm.Feminine]: null,
    [GenderedForm.Neuter]: null,
    [GenderedForm.Plural]: null
  };

  return {
    [Case.Nominative]: { ...forms },
    [Case.Accusative]: { ...forms },
    [Case.Dative]: { ...forms },
    [Case.Genitive]: { ...forms }
  };
};

const makeAdjective = (lemma: string): GermanAdjective => ({
  lemma,
  language: LanguageCode.German,
  type: WordType.Adjective,
  translations,
  singularOnly: false,
  predicativeOnly: false,
  notDeclinable: false,
  strong: makeDeclension(),
  weak: makeDeclension(),
  mixed: makeDeclension()
});

const noun = makeNoun('Hund');
const haus = makeNoun('Haus');
const adjective = makeAdjective('schön');
const rufen = makeVerb('rufen');
const anfangen = makeVerb('anfangen');
const anrufen = makeVerb('anrufen');
const abfahren = makeVerb('abfahren');
const fangen = makeVerb('fangen');
const hoeren = makeVerb('hören');
const aufhoeren = makeVerb('aufhören');
const fahren = makeVerb('fahren');
const schnellfahren = makeVerb('schnellfahren');
const werden = makeVerb('werden');
const muessen = makeVerb('müssen');
const sehen = makeVerb('sehen');
const aussehen = makeVerb('aussehen');
const haben = makeVerb('haben');
const bauen = makeVerb('bauen');
const wiederbauen = makeVerb('wiederbauen');
const aufbauen = makeVerb('aufbauen');
const wiederaufbauen = makeVerb('wiederaufbauen');
const anziehen = makeVerb('anziehen');

const lookupTables: LookupTables<LanguageCode.German> = {
  [WordType.Noun]: {
    hund: noun,
    haus: haus
  },
  [WordType.Verb]: {
    ruf: rufen,
    ruft: rufen,
    anruf: anrufen,
    anruft: anrufen,
    abfährt: abfahren,
    fängt: fangen,
    anfängt: anfangen,
    hört: hoeren,
    aufhört: aufhoeren,
    fährt: fahren,
    schnellfährt: schnellfahren,
    wird: werden,
    muss: muessen,
    anrufen: anrufen,
    sieht: sehen,
    aussieht: aussehen,
    hat: haben,
    angerufen: anrufen,
    anzurufen: anrufen,
    zieht: anziehen,
    anzieht: anziehen,
    baut: bauen,
    wiederbaut: wiederbauen,
    aufbaut: aufbauen,
    wiederaufbaut: wiederaufbauen
  },
  [WordType.Adjective]: {
    schön: adjective
  }
};

const lookupTablesWithoutSeparableStem: LookupTables<LanguageCode.German> = {
  ...lookupTables,
  [WordType.Verb]: {
    anruft: anrufen
  }
};

const token = (text: string, tag: GermanPosTag): SpacyToken => ({
  text,
  tag,
  case: SpacyCase.Nom
});

const matchedLemmas = (words: (LanguageWord<LanguageCode.German> | undefined)[]) =>
  words.map((word) => word?.lemma);

const cases: {
  name: string;
  sentence: SpacyToken[];
  expected: (LanguageWord<LanguageCode.German> | undefined)[];
  lookupTables?: LookupTables<LanguageCode.German>;
}[] = [
  {
    name: 'returns an empty result for an empty sentence',
    sentence: [],
    expected: []
  },
  {
    name: 'preserves each token in a punctuation-only sentence',
    sentence: [
      token('.', GermanPosTag.SentenceFinalPunct),
      token(',', GermanPosTag.Comma),
      token(':', GermanPosTag.InternalPunct)
    ],
    expected: [undefined, undefined, undefined]
  },
  {
    name: 'matches a noun',
    sentence: [token('Hund', GermanPosTag.Noun)],
    expected: [noun]
  },
  {
    name: 'matches a noun case-insensitively',
    sentence: [token('HUND', GermanPosTag.Noun)],
    expected: [noun]
  },
  {
    name: 'matches an attributive adjective',
    sentence: [token('schön', GermanPosTag.AttributiveAdjective)],
    expected: [adjective]
  },
  {
    name: 'matches a predicative adjective',
    sentence: [token('schön', GermanPosTag.AdverbialPredicateAdjective)],
    expected: [adjective]
  },
  {
    name: 'matches an inflected verb',
    sentence: [token('RUFT', GermanPosTag.FiniteFullVerb)],
    expected: [rufen]
  },
  {
    name: 'leaves an unhandled pronoun unmatched',
    sentence: [token('Er', GermanPosTag.NonReflexivePersonalPronoun)],
    expected: [undefined]
  },
  {
    name: 'leaves a verb unmatched when its form is absent from the lookup table',
    sentence: [token('zaubert', GermanPosTag.FiniteFullVerb)],
    expected: [undefined]
  },
  {
    name: 'leaves a noun unmatched when it is absent from the lookup table',
    sentence: [token('Katze', GermanPosTag.Noun)],
    expected: [undefined]
  },
  {
    name: 'matches noun, adjective, and verb tokens in sequence',
    sentence: [
      token('Hund', GermanPosTag.Noun),
      token('schön', GermanPosTag.AttributiveAdjective),
      token('ruft', GermanPosTag.FiniteFullVerb)
    ],
    expected: [noun, adjective, rufen]
  },
  {
    name: 'preserves a sentence-final punctuation position',
    sentence: [
      token('ruft', GermanPosTag.FiniteFullVerb),
      token('.', GermanPosTag.SentenceFinalPunct)
    ],
    expected: [rufen, undefined]
  },
  {
    name: 'returns an undefined placeholder for a comma to preserve token alignment',
    sentence: [
      token('Hund', GermanPosTag.Noun),
      token(',', GermanPosTag.Comma),
      token('ruft', GermanPosTag.FiniteFullVerb)
    ],
    expected: [noun, undefined, rufen]
  },
  {
    name: 'combines a verb with its separable particle',
    sentence: [
      token('ruft', GermanPosTag.FiniteFullVerb),
      token('an', GermanPosTag.SeparableVerbalParticle)
    ],
    expected: [anrufen, undefined]
  },
  {
    name: 'matches a separable verb in the imperative',
    sentence: [
      token('Ruf', GermanPosTag.ImperativeFullVerb),
      token('ihn', GermanPosTag.NonReflexivePersonalPronoun),
      token('an', GermanPosTag.SeparableVerbalParticle),
      token('!', GermanPosTag.SentenceFinalPunct)
    ],
    expected: [anrufen, undefined, undefined, undefined]
  },
  {
    name: 'matches separable verbs case-insensitively',
    sentence: [
      token('RUFT', GermanPosTag.FiniteFullVerb),
      token('AN', GermanPosTag.SeparableVerbalParticle)
    ],
    expected: [anrufen, undefined]
  },
  {
    name: 'resolves a separable verb when its stem is not a lookup key',
    sentence: [
      token('ruft', GermanPosTag.FiniteFullVerb),
      token('an', GermanPosTag.SeparableVerbalParticle)
    ],
    expected: [anrufen, undefined],
    lookupTables: lookupTablesWithoutSeparableStem
  },
  {
    name: 'ignores a separable particle when no verb precedes it',
    sentence: [token('an', GermanPosTag.SeparableVerbalParticle)],
    expected: [undefined]
  },
  {
    name: 'does not attach a leading particle to a later verb',
    sentence: [
      token('an', GermanPosTag.SeparableVerbalParticle),
      token('ruft', GermanPosTag.FiniteFullVerb)
    ],
    expected: [undefined, rufen]
  },
  {
    name: 'resets pending-verb tracking after each particle before matching the next verb',
    sentence: [
      token('fängt', GermanPosTag.FiniteFullVerb),
      token('an', GermanPosTag.SeparableVerbalParticle),
      token('und', GermanPosTag.CoordinateConjunction),
      token('hört', GermanPosTag.FiniteFullVerb),
      token('auf', GermanPosTag.SeparableVerbalParticle)
    ],
    expected: [anfangen, undefined, undefined, aufhoeren, undefined]
  },
  {
    name: 'matches a modal and its infinitive in a realistic clause',
    sentence: [
      token('Er', GermanPosTag.NonReflexivePersonalPronoun),
      token('muss', GermanPosTag.FiniteModalVerb),
      token('heute', GermanPosTag.Adverb),
      token('anrufen', GermanPosTag.InfinitiveFullVerb),
      token('.', GermanPosTag.SentenceFinalPunct)
    ],
    expected: [undefined, muessen, undefined, anrufen, undefined]
  },
  {
    name: 'matches a separable verb across intervening object words',
    sentence: [
      token('ruft', GermanPosTag.FiniteFullVerb),
      token('den', GermanPosTag.Article),
      token('Hund', GermanPosTag.Noun),
      token('an', GermanPosTag.SeparableVerbalParticle)
    ],
    expected: [anrufen, undefined, noun, undefined]
  },
  {
    name: 'matches a separable verb across an adverb',
    sentence: [
      token('ruft', GermanPosTag.FiniteFullVerb),
      token('heute', GermanPosTag.Adverb),
      token('an', GermanPosTag.SeparableVerbalParticle)
    ],
    expected: [anrufen, undefined, undefined]
  },
  {
    name: 'keeps a negation token between a verb and its particle',
    sentence: [
      token('ruft', GermanPosTag.FiniteFullVerb),
      token('nicht', GermanPosTag.NegativeParticle),
      token('an', GermanPosTag.SeparableVerbalParticle)
    ],
    expected: [anrufen, undefined, undefined]
  },
  {
    name: 'leaves a particle unmatched when the combined form is absent',
    sentence: [
      token('fährt', GermanPosTag.FiniteFullVerb),
      token('hin', GermanPosTag.SeparableVerbalParticle)
    ],
    expected: [fahren, undefined]
  },
  {
    name: 'combines both particle tokens to match a super-separable verb',
    sentence: [
      token('baut', GermanPosTag.FiniteFullVerb),
      token('das', GermanPosTag.Article),
      token('Haus', GermanPosTag.Noun),
      token('wieder', GermanPosTag.SeparableVerbalParticle),
      token('auf', GermanPosTag.SeparableVerbalParticle),
      token('.', GermanPosTag.SentenceFinalPunct)
    ],
    expected: [wiederaufbauen, undefined, haus, undefined, undefined, undefined]
  },
  {
    name: 'matches a separable verb while retaining an intervening adjective',
    sentence: [
      token('sieht', GermanPosTag.FiniteFullVerb),
      token('schön', GermanPosTag.AdverbialPredicateAdjective),
      token('aus', GermanPosTag.SeparableVerbalParticle),
      token('.', GermanPosTag.SentenceFinalPunct)
    ],
    expected: [aussehen, adjective, undefined, undefined]
  },
  {
    name: 'matches an auxiliary and participle independently',
    sentence: [
      token('Er', GermanPosTag.NonReflexivePersonalPronoun),
      token('hat', GermanPosTag.FiniteAuxiliaryVerb),
      token('den', GermanPosTag.Article),
      token('Hund', GermanPosTag.Noun),
      token('angerufen', GermanPosTag.PerfectFullVerb),
      token('.', GermanPosTag.SentenceFinalPunct)
    ],
    expected: [undefined, haben, undefined, noun, anrufen, undefined]
  },
  {
    name: 'matches a zu-infinitive form',
    sentence: [token('anzurufen', GermanPosTag.ZuInfinitiveFullVerb)],
    expected: [anrufen]
  },
  {
    name: 'does not reinterpret a final adverb as a separable particle',
    sentence: [
      token('fährt', GermanPosTag.FiniteFullVerb),
      token('schnell', GermanPosTag.Adverb),
      token('.', GermanPosTag.SentenceFinalPunct)
    ],
    expected: [fahren, undefined, undefined]
  },
  {
    name: 'keeps a final adjective match instead of combining it with the verb',
    sentence: [
      token('sieht', GermanPosTag.FiniteFullVerb),
      token('schön', GermanPosTag.AdverbialPredicateAdjective),
      token('.', GermanPosTag.SentenceFinalPunct)
    ],
    expected: [sehen, adjective, undefined]
  },
  {
    name: 'keeps pending-verb tracking across parenthetical commas until the particle',
    sentence: [
      token('Er', GermanPosTag.NonReflexivePersonalPronoun),
      token('ruft', GermanPosTag.FiniteFullVerb),
      token(',', GermanPosTag.Comma),
      token('wie', GermanPosTag.SubordinateSentenceConjunction),
      token('immer', GermanPosTag.Adverb),
      token(',', GermanPosTag.Comma),
      token('seinen', GermanPosTag.AttributivePossessivePronoun),
      token('Hund', GermanPosTag.Noun),
      token('an', GermanPosTag.SeparableVerbalParticle),
      token('.', GermanPosTag.SentenceFinalPunct)
    ],
    expected: [
      undefined,
      anrufen,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      noun,
      undefined,
      undefined
    ]
  },
  {
    name: 'preserves punctuation slots and resets verb tracking at a clause boundary',
    sentence: [
      token('fährt', GermanPosTag.FiniteFullVerb),
      token(';', GermanPosTag.InternalPunct),
      token('fährt', GermanPosTag.FiniteFullVerb),
      token('ab', GermanPosTag.SeparableVerbalParticle),
      token('.', GermanPosTag.SentenceFinalPunct)
    ],
    expected: [fahren, undefined, abfahren, undefined, undefined]
  }
];

test.each(cases)('$name', ({ sentence, expected, lookupTables: testLookupTables }) => {
  const actual = matchGermanSentence(sentence, testLookupTables ?? lookupTables);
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

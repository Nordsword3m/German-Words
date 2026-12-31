import { SpacyToken, isTagofType } from '../nlp.ts';
import { LanguageCode, LanguageWord, WordType } from '../types.ts';
import { LookupTables } from '../wordLookup.ts';

export enum GermanPosTag {
  InternalPunct = '$(',
  Comma = '$,',
  SentenceFinalPunct = '$.',
  WordRemnant = 'TRUNC',
  NonWord = 'XY',
  Whitespace = '_SP',
  Number = 'CARD',

  AttributiveAdjective = 'ADJA',
  AdverbialPredicateAdjective = 'ADJD',

  Adverb = 'ADV',
  PronomialAdverb = 'PROAV',

  PostPosition = 'APPO',
  PrepositionLeft = 'APPR',
  PrepositionArticle = 'APPRART',
  PrepositionRight = 'APZR',

  Article = 'ART',
  Foreign = 'FM',
  Interjection = 'ITJ',

  ComparativeConjunction = 'KOKOM',
  CoordinateConjunction = 'KON',
  SubordinateZuInfConjunction = 'KOUI',
  SubordinateSentenceConjunction = 'KOUS',

  ProperNoun = 'NE',
  Noun = 'NN',
  ProperNoun2 = 'NNE',

  AttributiveDemonstrativePronoun = 'PDAT',
  SubstitutingDemonstrativePronoun = 'PDS',
  IndefinitePronounWithoutDeterminer = 'PIAT',
  SubstitutingIndefinitePronoun = 'PIS',
  NonReflexivePersonalPronoun = 'PPER',
  AttributivePossessivePronoun = 'PPOSAT',
  SubstitutingPossessivePronoun = 'PPOSS',
  AttributiveRelativePronoun = 'PRELAT',
  SubstitutingRelativePronoun = 'PRELS',
  ReflexivePersonalPronoun = 'PRF',
  AttributiveInterrogativePronoun = 'PWAT',
  AdverbialInterrogativeOrRelativePronoun = 'PWAV',
  SubstitutingInterrogativePronoun = 'PWS',

  ParticleWithAdjectiveOrAdverb = 'PTKA',
  AnswerParticle = 'PTKANT',
  NegativeParticle = 'PTKNEG',
  SeparableVerbalParticle = 'PTKVZ',
  ZuBeforeInf = 'PTKZU',

  FiniteAuxiliaryVerb = 'VAFIN',
  ImperativeAuxiliaryVerb = 'VAIMP',
  InfinitiveAuxiliaryVerb = 'VAINF',
  PerfectAuxiliaryVerb = 'VAPP',
  FiniteModalVerb = 'VMFIN',
  InfinitiveModalVerb = 'VMINF',
  PerfectModalVerb = 'VMPP',
  FiniteFullVerb = 'VVFIN',
  ImperativeFullVerb = 'VVIMP',
  InfinitiveFullVerb = 'VVINF',
  ZuInfinitiveFullVerb = 'VVIZU',
  PerfectFullVerb = 'VVPP'
}

export const matchGermanSentence = (
  sentence: SpacyToken[],
  lookupTables: LookupTables<LanguageCode.German>
): (LanguageWord<LanguageCode.German> | undefined)[] => {
  const matched: (LanguageWord<LanguageCode.German> | undefined)[] = [];
  let pendingVerb:
    | {
        outputIndex: number;
        tokenIndex: number;
        particles: string[];
      }
    | undefined;

  const resolvePendingVerb = () => {
    if (!pendingVerb || pendingVerb.particles.length === 0) {
      return;
    }

    const combinedForm = [...pendingVerb.particles, sentence[pendingVerb.tokenIndex].text]
      .join('')
      .toLowerCase();
    matched[pendingVerb.outputIndex] =
      lookupTables[WordType.Verb][combinedForm] ?? matched[pendingVerb.outputIndex];
    pendingVerb = undefined;
  };

  for (let i = 0; i < sentence.length; i++) {
    const token = sentence[i];
    const isComma = token.tag === GermanPosTag.Comma;

    if (isTagofType(token.tag, LanguageCode.German, 'punctuation')) {
      matched.push(undefined);

      if (!isComma) {
        resolvePendingVerb();
        pendingVerb = undefined;
      }

      continue;
    }

    if (
      pendingVerb?.particles.length &&
      !isTagofType(token.tag, LanguageCode.German, 'separableParticle')
    ) {
      resolvePendingVerb();
    }

    if (isTagofType(token.tag, LanguageCode.German, 'noun')) {
      matched.push(lookupTables[WordType.Noun][token.text.toLowerCase()]);
      continue;
    }

    if (isTagofType(token.tag, LanguageCode.German, 'adjective')) {
      matched.push(lookupTables[WordType.Adjective][token.text.toLowerCase()]);
      continue;
    }

    if (isTagofType(token.tag, LanguageCode.German, 'verb')) {
      pendingVerb = {
        outputIndex: matched.length,
        tokenIndex: i,
        particles: []
      };
      matched.push(lookupTables[WordType.Verb][token.text.toLowerCase()]);
      continue;
    }

    if (isTagofType(token.tag, LanguageCode.German, 'separableParticle')) {
      if (pendingVerb) {
        pendingVerb.particles.push(token.text);
      }
      matched.push(undefined);
      continue;
    }

    matched.push(undefined);
  }

  resolvePendingVerb();

  return matched;
};

import {
  Gender,
  LanguageCode,
  LanguageCodes,
  LanguageGenderedForms,
  Pronoun,
  Pronouns,
  SimpleForms,
  SpanishNoun,
  SpanishVerb,
  SpanishAdjective,
  WordBase,
  WordType
} from '../types.ts';
import { Validator } from '../validation.ts';

const validateRequiredWord = (
  validator: Validator,
  field: string,
  word: string | null | undefined,
  extraAllowedChars = ''
) => {
  if (typeof word !== 'string') {
    validator.validateCondition(field, () => false, 'Must be a string');
    return;
  }
  validator.validateWord(field, word, extraAllowedChars);
};

const validateObjectKeys = (
  validator: Validator,
  field: string,
  value: unknown,
  allowedKeys: readonly string[]
) => {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    validator.validateCondition(field, () => false, 'Must be an object');
    return;
  }
  Object.keys(value).forEach((key) => {
    validator.validateCondition(
      field ? `${field}.${key}` : key,
      () => allowedKeys.includes(key),
      'Unexpected field'
    );
  });
};

const validateSpanishBase = (
  validator: Validator,
  word: WordBase,
  type: WordType,
  fields: readonly string[]
) => {
  validateObjectKeys(validator, '', word, [
    'lemma',
    'language',
    'type',
    'translations',
    'frequency',
    ...fields
  ]);
  validateRequiredWord(validator, 'lemma', word.lemma);
  validator.validateOneOfType('language', word.language, [LanguageCode.Spanish]);
  validator.validateOneOfType('type', word.type, [type]);
  validateObjectKeys(validator, 'translations', word.translations, LanguageCodes);
  LanguageCodes.forEach((language) => {
    const translations = word.translations?.[language];
    if (!Array.isArray(translations)) {
      validator.validateCondition(`translations.${language}`, () => false, 'Must be an array');
      return;
    }
    translations.forEach((translation, index) => {
      const field = `translations.${language}.${index}`;
      if (typeof translation !== 'string') {
        validator.validateCondition(field, () => false, 'Must be a string');
      } else {
        validator.validateTranslation(field, translation, language);
      }
    });
  });
  if (word.frequency !== undefined) {
    validator.validateCondition(
      'frequency',
      () =>
        typeof word.frequency === 'number' &&
        Number.isFinite(word.frequency) &&
        word.frequency >= 0,
      'Must be a finite non-negative number'
    );
  }
};

export const validateSpanishNoun = (noun: SpanishNoun) => {
  const validator = new Validator(LanguageCode.Spanish);

  validateSpanishBase(validator, noun, WordType.Noun, ['gender', 'cases']);
  validator.validateOneOfType('gender', noun.gender, [Gender.Masculine, Gender.Feminine]);
  validateObjectKeys(validator, 'cases', noun.cases, ['na']);
  validateObjectKeys(validator, 'cases.na', noun.cases?.na, SimpleForms);
  SimpleForms.forEach((form) => {
    validateRequiredWord(validator, `cases.na.${form}`, noun.cases?.na?.[form]);
  });

  validator.assertValid(noun);
};

export const validateSpanishVerb = (verb: SpanishVerb) => {
  const validator = new Validator(LanguageCode.Spanish);

  validateSpanishBase(validator, verb, WordType.Verb, [
    'modal',
    'pronomial',
    'present',
    'preterite',
    'imperfect',
    'future',
    'imperative',
    'gerund',
    'participle',
    'impersonalPresent'
  ]);
  validator.validateIsBoolean('modal', verb.modal);
  validator.validateIsBoolean('pronomial', verb.pronomial);

  const reflexiveInfinitive =
    typeof verb.lemma === 'string' && verb.lemma.toLowerCase().endsWith('se');
  if (reflexiveInfinitive) {
    validator.validateCondition('pronomial', () => verb.pronomial === true, 'Must be pronomial');
  }

  const pronouns = [
    Pronoun.FirstPersonSingular,
    Pronoun.SecondPersonSingular,
    Pronoun.ThirdPersonSingular,
    Pronoun.FirstPersonPlural,
    Pronoun.SecondPersonPlural,
    Pronoun.ThirdPersonPlural
  ];
  const reflexiveClitics = {
    [Pronoun.FirstPersonSingular]: 'me',
    [Pronoun.SecondPersonSingular]: 'te',
    [Pronoun.ThirdPersonSingular]: 'se',
    [Pronoun.FirstPersonPlural]: 'nos',
    [Pronoun.SecondPersonPlural]: 'os',
    [Pronoun.ThirdPersonPlural]: 'se',
    [Pronoun.FormalSecondPersonSingular]: 'se',
    [Pronoun.FormalSecondPersonPlural]: 'se'
  };
  (['present', 'preterite', 'imperfect', 'future'] as const).forEach((tense) => {
    validateObjectKeys(validator, tense, verb[tense], Pronouns);
    const validateConjugation = (pronoun: Pronoun) => {
      const form = verb[tense]?.[pronoun];
      const field = `${tense}.${pronoun}`;
      validateRequiredWord(validator, field, form, ' ');
      if (typeof form === 'string' && form) {
        validator.validateCondition(
          field,
          () => /^[^ ]+(?: [^ ]+){0,2}$/.test(form),
          'Must contain one to three words separated by single spaces'
        );
        if (reflexiveInfinitive) {
          validator.validateCondition(
            field,
            () => form.toLowerCase().startsWith(`${reflexiveClitics[pronoun]} `),
            `Must start with '${reflexiveClitics[pronoun]} '`
          );
        }
      }
    };

    pronouns.forEach(validateConjugation);
    [Pronoun.FormalSecondPersonSingular, Pronoun.FormalSecondPersonPlural].forEach((pronoun) => {
      if (verb[tense]?.[pronoun] !== undefined) validateConjugation(pronoun);
    });
    (
      [
        [Pronoun.FormalSecondPersonSingular, Pronoun.ThirdPersonSingular],
        [Pronoun.FormalSecondPersonPlural, Pronoun.ThirdPersonPlural]
      ] as const
    ).forEach(([formal, thirdPerson]) => {
      const form = verb[tense]?.[formal];
      const equivalent = verb[tense]?.[thirdPerson];
      if (typeof form === 'string' && typeof equivalent === 'string') {
        validator.validateCondition(
          `${tense}.${formal}`,
          () => form === equivalent,
          `Must match ${tense}.${thirdPerson}`
        );
      }
    });
  });

  const imperativePronouns = [Pronoun.SecondPersonSingular, Pronoun.SecondPersonPlural] as const;
  validateObjectKeys(validator, 'imperative', verb.imperative, imperativePronouns);
  imperativePronouns.forEach((pronoun) => {
    const form = verb.imperative?.[pronoun];
    const field = `imperative.${pronoun}`;
    validateRequiredWord(validator, field, form);
    if (reflexiveInfinitive && typeof form === 'string' && form) {
      const clitic = pronoun === Pronoun.SecondPersonSingular ? 'te' : 'os';
      validator.validateCondition(
        field,
        () => form.toLowerCase().endsWith(clitic),
        `Must end with '${clitic}'`
      );
    }
  });
  validateRequiredWord(validator, 'gerund', verb.gerund);
  validateRequiredWord(validator, 'participle', verb.participle);
  if (verb.impersonalPresent !== undefined) {
    validateRequiredWord(validator, 'impersonalPresent', verb.impersonalPresent);
  }

  validator.assertValid(verb);
};

export const validateSpanishAdjective = (adjective: SpanishAdjective) => {
  const validator = new Validator(LanguageCode.Spanish);

  validateSpanishBase(validator, adjective, WordType.Adjective, [
    'invariable',
    'forms',
    'comparative',
    'superlative',
    'apocopated',
    'commonNouns'
  ]);
  validator.validateIsBoolean('invariable', adjective.invariable);
  validateObjectKeys(validator, 'forms', adjective.forms, ['na']);
  validateObjectKeys(
    validator,
    'forms.na',
    adjective.forms?.na,
    LanguageGenderedForms[LanguageCode.Spanish]
  );
  LanguageGenderedForms[LanguageCode.Spanish].forEach((form) => {
    validateRequiredWord(validator, `forms.na.${form}`, adjective.forms?.na?.[form]);
  });
  if (typeof adjective.lemma === 'string' && typeof adjective.forms?.na?.m === 'string') {
    validator.validateCondition(
      'forms.na.m',
      () => adjective.forms.na.m === adjective.lemma,
      'Must match the lemma'
    );
  }
  if (adjective.invariable === true) {
    validator.validateCondition(
      'forms.na.f',
      () => adjective.forms?.na?.f === adjective.forms?.na?.m,
      'Must match the masculine form when gender-invariable'
    );
    validator.validateCondition(
      'forms.na.fp',
      () => adjective.forms?.na?.fp === adjective.forms?.na?.p,
      'Must match the masculine plural when gender-invariable'
    );
  }
  (['comparative', 'superlative', 'apocopated'] as const).forEach((field) => {
    if (adjective[field] !== undefined) {
      validateRequiredWord(validator, field, adjective[field]);
    }
  });
  if (adjective.commonNouns !== undefined) {
    if (!Array.isArray(adjective.commonNouns)) {
      validator.validateCondition('commonNouns', () => false, 'Must be an array');
    } else {
      adjective.commonNouns.forEach((noun, index) => {
        validateRequiredWord(validator, `commonNouns.${index}`, noun);
      });
    }
  }

  validator.assertValid(adjective);
};

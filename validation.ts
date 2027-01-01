import {
  WordBase,
  WordTypes,
  LanguageCode,
  LanguageCodes,
  WordType,
  LanguageWords,
  LanguageWord
} from './types.ts';
import {
  validateGermanNoun,
  validateGermanVerb,
  validateGermanAdjective
} from './validators/de-validator.ts';
import {
  validateSpanishAdjective,
  validateSpanishNoun,
  validateSpanishVerb
} from './validators/es-validators.ts';

const allowedChars: { [key in LanguageCode]: string } = {
  [LanguageCode.English]: 'a-zA-Zé',
  [LanguageCode.German]: 'a-zA-ZäöüÄÖÜß\\-é',
  [LanguageCode.Spanish]: 'a-zA-ZáéíóúÁÉÍÓÚñÑüÜ'
};

export const CharBlacklist: { [key in LanguageCode]: string } = {
  [LanguageCode.English]: 'ä(λ/íóñèïüε',
  [LanguageCode.German]: 'óêíúè',
  [LanguageCode.Spanish]: 'ä'
};

export class Validator {
  language: LanguageCode;
  errors: { [key: string]: string } = {};

  constructor(language: LanguageCode) {
    this.language = language;
  }

  assertValid(obj: object) {
    if (Object.keys(this.errors).length > 0) {
      throw new Error(
        `\nObject: ${JSON.stringify(obj, null, 2)}\n\nErrors:${JSON.stringify(this.errors, null, 2)}`
      );
    }
  }

  validatePresence(fieldName: string, field: string): boolean {
    if (!field) {
      this.errors[fieldName] = "Can't be blank";
      return false;
    }

    return true;
  }

  validateWord(
    fieldName: string,
    word: string | null | undefined,
    extraAllowedChars = ''
  ): boolean {
    if (word === null) {
      return false;
    }

    const regex = new RegExp(`^[${allowedChars[this.language]}${extraAllowedChars}]+$`, 'g');

    if (!word || !regex.test(word)) {
      this.errors[fieldName] = `Invalid '${word}'`;
      return false;
    }

    return true;
  }

  validateTranslation(fieldName: string, translation: string, lang: LanguageCode) {
    if (!translation || !new RegExp(`^[${allowedChars[lang]}\\/ '-’]+$`, 'g').test(translation)) {
      this.errors[fieldName] = `Invalid '${translation}'`;
    }
  }

  validateRange(fieldName: string, field: number, min: number, max: number): boolean {
    if (field < min || field > max) {
      this.errors[fieldName] = `'${field}' is not in range ${min} - ${max}`;
      return false;
    }

    return true;
  }

  validateOneOfType<T>(fieldName: string, field: T, validValues: T[]) {
    if (this.validatePresence(fieldName, field as string) && !validValues.includes(field)) {
      this.errors[fieldName] = `'${field}' must be one of ${validValues.join(', ')}`;
    }
  }

  validateOneOfTypeOrNull<T>(fieldName: string, field: T, validValues: T[]) {
    if (field !== null && !validValues.includes(field)) {
      this.errors[fieldName] = `'${field}' must be one of ${validValues.join(', ')}`;
    }
  }

  validateIsBoolean(fieldName: string, field: boolean) {
    if (typeof field !== 'boolean') {
      this.errors[fieldName] = `'${field}' must be a boolean`;
    }
  }

  validateContains(fieldName: string, field: string, substring: string) {
    if (!field.includes(substring)) {
      this.errors[fieldName] = `'${field}' must include '${substring}'`;
    }
  }

  validateNotContains(fieldName: string, field: string, substring: string) {
    if (field.includes(substring)) {
      this.errors[fieldName] = `'${field}' must not include '${substring}'`;
    }
  }

  validateCondition(fieldName: string, condition: () => boolean, msg: string) {
    if (!condition()) {
      this.errors[fieldName] = msg;
    }
  }

  validateIsNull(fieldName: string, field: string | null) {
    if (field !== null) {
      this.errors[fieldName] = `'${field}' must be undefined`;
    }
  }

  validateIsUndefined(fieldName: string, field: string | undefined) {
    if (field !== undefined) {
      this.errors[fieldName] = `'${field}' must be undefined`;
    }
  }

  validateWordCount(fieldName: string, field: string | undefined, count: number) {
    if ((field?.split(' ').length ?? 0) !== count) {
      this.errors[fieldName] = `'${field}' must have ${count} words`;
    }
  }

  validateEqual(fieldName: string, val1: string | null, val2: string | null) {
    if (val1 !== val2) {
      this.errors[fieldName] = `'${val1}' must be equal to '${val2}'`;
    }
  }

  validateFalse(fieldName: string, condition: boolean, msg: string) {
    if (condition) {
      this.errors[fieldName] = msg;
    }
  }
}

export const validateWordBase = (word: WordBase) => {
  const validator = new Validator(word.language);

  validator.validateWord('lemma', word.lemma);
  validator.validateOneOfType('type', word.type, WordTypes);

  LanguageCodes.forEach((lang) => {
    word.translations[lang].forEach((translation, i) => {
      validator.validateTranslation(`translations.${lang}.[${i}]`, translation, lang);
    });
  });

  validator.assertValid(word);
};

export type WordValidator<L extends LanguageCode, T extends WordType> = (
  word: LanguageWords[L][T]
) => void;

const placeholderValidator: WordValidator<LanguageCode, WordType> = () => {};

export const languageValidators: {
  [L in LanguageCode]: {
    [T in WordType]: WordValidator<L, T>;
  };
} = {
  [LanguageCode.German]: {
    [WordType.Noun]: validateGermanNoun,
    [WordType.Verb]: validateGermanVerb,
    [WordType.Adjective]: validateGermanAdjective
  },
  [LanguageCode.Spanish]: {
    [WordType.Noun]: validateSpanishNoun,
    [WordType.Verb]: validateSpanishVerb,
    [WordType.Adjective]: validateSpanishAdjective
  },
  [LanguageCode.English]: {
    [WordType.Noun]: placeholderValidator,
    [WordType.Verb]: placeholderValidator,
    [WordType.Adjective]: placeholderValidator
  }
};

export const validateWords = <L extends LanguageCode>(language: L, words: LanguageWord<L>[]) => {
  words.forEach((word) => {
    switch (word.type) {
      case WordType.Noun:
        languageValidators[language][WordType.Noun](word as LanguageWords[L][WordType.Noun]);
        break;
      case WordType.Verb:
        languageValidators[language][WordType.Verb](word as LanguageWords[L][WordType.Verb]);
        break;
      case WordType.Adjective:
        languageValidators[language][WordType.Adjective](
          word as LanguageWords[L][WordType.Adjective]
        );
        break;
    }
  });
};

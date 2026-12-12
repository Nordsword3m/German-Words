import { WordBase, WordTypes, LanguageCode, LanguageCodes } from './types.ts';

export class Validator {
  language: LanguageCode;
  errors: { [key: string]: string } = {};
  allowedChars: { [key in LanguageCode]: string } = {
    [LanguageCode.English]: 'a-zA-Z',
    [LanguageCode.German]: 'a-zA-ZäöüÄÖÜß\\-',
    [LanguageCode.Spanish]: 'a-zA-ZáéíóúÁÉÍÓÚñÑüÜ'
  };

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
    extraAllowedChars = '',
    numbersAllowed = false,
    nullAllowed = false
  ): boolean {
    if (word === null && nullAllowed) {
      return true;
    }

    const regex = new RegExp(
      `^[${this.allowedChars[this.language]}${extraAllowedChars}${numbersAllowed ? '0-9' : ''}]+$`,
      'g'
    );

    if (!word || !regex.test(word)) {
      this.errors[fieldName] = `Invalid '${word}'`;
      return false;
    }

    return true;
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

export const validateWordBase = (word: WordBase, language: LanguageCode) => {
  const validator = new Validator(language);

  validator.validateWord('word', word.lemma, '·');
  validator.validateCondition(
    'word',
    () => (word.lemma.match(/·/g) || []).length <= 1,
    "Word must have at most one '·'"
  );
  validator.validateOneOfType('type', word.type, WordTypes);

  LanguageCodes.forEach((lang) => {
    word.translations[lang].forEach((translations, i) => {
      validator.validateWord(`translations.${lang}.[${i}]`, translations, '', true);
    });
  });

  validator.assertValid(word);
};

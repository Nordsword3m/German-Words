import {
  GermanNoun,
  GermanVerb,
  GermanAdjective,
  LanguageCode,
  Genders,
  LanguageCases,
  SimpleForms,
  Pronoun,
  LanguageGenderedForms
} from '../types.ts';
import { Validator } from '../validation.ts';

export const validateGermanNoun = (noun: GermanNoun) => {
  const validator = new Validator(LanguageCode.German);

  validator.validateIsBoolean('singularOnly', noun.singularOnly);
  validator.validateIsBoolean('pluralOnly', noun.pluralOnly);
  validator.validateCondition(
    'singularOnly/pluralOnly',
    () => !noun.singularOnly || !noun.pluralOnly,
    "Can't be singularOnly and pluralOnly at the same time"
  );
  validator.validateIsBoolean('noArticle', noun.noArticle);

  if (noun.noArticle) {
    validator.validateIsNull('gender', noun.gender);
  } else {
    if (!noun.pluralOnly) {
      validator.validateOneOfTypeOrNull('gender', noun.gender, Genders);
    }
  }

  LanguageCases[LanguageCode.German].forEach((c) => {
    if (!noun.singularOnly && !noun.pluralOnly) {
      SimpleForms.forEach((f) => {
        validator.validateWord(`${c}.${f}`, noun.cases[c][f]);
      });
    } else if (noun.singularOnly) {
      validator.validateWord(`${c}.singular`, noun.cases[c].singular);
      validator.validateIsNull(`${c}.plural`, noun.cases[c].plural);
    } else if (noun.pluralOnly) {
      validator.validateIsNull(`${c}.singular`, noun.cases[c].singular);
      validator.validateWord(`${c}.plural`, noun.cases[c].plural);
    }
  });

  validator.assertValid(noun);
};

export const validateGermanVerb = (verb: GermanVerb) => {
  const validator = new Validator(LanguageCode.German);

  validator.validateIsBoolean('separable', verb.separable);

  const separableChar = verb.separable ? ' ' : '';

  if (verb.separable) {
    validator.validateCondition(
      'zuinfinitive',
      () =>
        /[a-zäöüß]zu[a-zäöü]/.test(verb.zuinfinitive) ||
        /[a-zäöüß] zu [a-zäöü]/.test(verb.zuinfinitive),
      "'zu' must be sandwiched"
    );
  } else {
    validator.validateContains('zuinfinitive', verb.zuinfinitive, 'zu');
  }

  const numBaseWords = verb.separable ? (verb.superSeparable ? 3 : 2) : 1;

  [
    Pronoun.FirstPersonSingular,
    Pronoun.SecondPersonSingular,
    Pronoun.ThirdPersonSingular,
    Pronoun.SecondPersonPlural,
    Pronoun.ThirdPersonPlural
  ].forEach((p) => {
    validator.validateWord(`present.${p}`, verb.present[p], '/' + separableChar);
    validator.validateWordCount(`present.${p}`, verb.present[p], numBaseWords);

    validator.validateWord(`simple.${p}`, verb.simple[p], '/' + separableChar);
    validator.validateWordCount(`simple.${p}`, verb.simple[p], numBaseWords);
  });

  if (!verb.modal) {
    validator.validateWord('imperative.du', verb.imperative[Pronoun.SecondPersonSingular], ' ');
    validator.validateWordCount(
      'imperative.du',
      verb.imperative[Pronoun.SecondPersonSingular],
      numBaseWords
    );

    validator.validateWord('imperative.ihr', verb.imperative[Pronoun.SecondPersonPlural], ' ');
    validator.validateWordCount(
      'imperative.ihr',
      verb.imperative[Pronoun.SecondPersonPlural],
      numBaseWords
    );
  } else {
    validator.validateFalse('reflexive', verb.reflexive, 'Modal verbs cannot be reflexive');
  }

  validator.validateWord('perfect', verb.perfect, ' ');
  validator.validateWord('gerund', verb.gerund, ' ');
  validator.validateWord('zuinfinitive', verb.zuinfinitive, ' ');

  validator.assertValid(verb);
};

export const validateGermanAdjective = (adjective: GermanAdjective) => {
  const validator = new Validator(LanguageCode.German);

  validator.validateIsBoolean('predicativeOnly', adjective.predicativeOnly);

  if (adjective.notDeclinable) {
    validator.validateEqual(
      'notDeclinable',
      adjective.strong.nominative.p,
      adjective.weak.genitive.p
    );
  }

  if (!adjective.notDeclinable) {
    LanguageCases[LanguageCode.German].forEach((c) => {
      LanguageGenderedForms[LanguageCode.German].forEach((g) => {
        if (adjective.predicativeOnly || (adjective.singularOnly && g === 'p')) {
          validator.validateIsNull(`strong.${c}.${g}`, adjective.strong[c][g]);
          validator.validateIsNull(`weak.${c}.${g}`, adjective.weak[c][g]);
          validator.validateIsNull(`mixed.${c}.${g}`, adjective.mixed[c][g]);
        } else {
          validator.validateWord(`strong.${c}.${g}`, adjective.strong[c][g]);
          validator.validateWord(`weak.${c}.${g}`, adjective.weak[c][g]);
          validator.validateWord(`mixed.${c}.${g}`, adjective.mixed[c][g]);
        }
      });
    });
  }

  validator.assertValid(adjective);
};

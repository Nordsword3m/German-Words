export enum WordType {
  Noun = 'noun',
  Verb = 'verb',
  Adjective = 'adjective'
}
export const WordTypes = Object.values(WordType);

export type WordInfo = {
  searchWord: string;
  pageWord: string | null;
  fileName: string | null;
  type: WordType | null;
  gender: Gender | null;
};

export enum LanguageCode {
  English = 'en',
  German = 'de',
  Spanish = 'es'
}
export const LanguageCodes = Object.values(LanguageCode);

export type WordBase = {
  lemma: string;
  language: LanguageCode;
  type: WordType;
  translations: { [lang in LanguageCode]: string[] };
  frequency?: number;
};

export enum Gender {
  Masculine = 'm',
  Feminine = 'f',
  Neuter = 'n'
}
export const Genders = Object.values(Gender);

export enum Case {
  Nominative = 'nominative',
  Accusative = 'accusative',
  Dative = 'dative',
  Genitive = 'genitive',
  NA = 'na'
}

export const LanguageCases = {
  [LanguageCode.German]: [Case.Nominative, Case.Accusative, Case.Dative, Case.Genitive],
  [LanguageCode.Spanish]: [Case.NA],
  [LanguageCode.English]: [Case.NA]
} as const;
export type Cases<L extends LanguageCode = LanguageCode> = (typeof LanguageCases)[L][number];

export const ShortCases = ['Nom.', 'Acc.', 'Dat.', 'Gen.'];
export type ShortCase = (typeof ShortCases)[number];
export const toShortCase = (c: Case): ShortCase => {
  switch (c) {
    case Case.Nominative:
      return 'Nom.';
    case Case.Accusative:
      return 'Acc.';
    case Case.Dative:
      return 'Dat.';
    case Case.Genitive:
      return 'Gen.';
    case Case.NA:
      return 'N/A';
  }
};

export enum SimpleForm {
  Singular = 'singular',
  Plural = 'plural'
}
export const SimpleForms = Object.values(SimpleForm);

export type BaseNoun<L extends LanguageCode = LanguageCode> = WordBase & {
  gender: Gender | null;
  // Cases for the noun, keyed by the relevant grammatical case for the language
  cases: {
    [key in Cases<L>]: {
      [f in SimpleForm]: string | null;
    };
  };
};
export type GermanNoun = BaseNoun<LanguageCode.German> & {
  // German-specific noun properties
  noArticle: boolean;
  singularOnly: boolean;
  pluralOnly: boolean;
};
export type SpanishNoun = BaseNoun<LanguageCode.Spanish>;

export enum Pronoun {
  FirstPersonSingular = 'fps',
  SecondPersonSingular = 'sps',
  ThirdPersonSingular = 'tps',
  FirstPersonPlural = 'fpp',
  SecondPersonPlural = 'spp',
  ThirdPersonPlural = 'tpp',
  FormalSecondPersonSingular = 'fsps',
  FormalSecondPersonPlural = 'fspp'
}
export const Pronouns = Object.values(Pronoun);

export type Conjugation = {
  [key in Pronoun]?: string;
};

export type Imperative = {
  [Pronoun.SecondPersonSingular]: string;
  [Pronoun.SecondPersonPlural]: string;
};

export type BaseVerb = WordBase & {
  modal: boolean;
  present: Conjugation;
  imperative: Imperative;
  gerund: string; // German: Partizip I (essend) | Spanish: Gerundio (comiendo)
};
export type GermanVerb = BaseVerb & {
  reflexive: boolean;
  separable: boolean;
  superSeparable: boolean;
  simple: Conjugation; // Präteritum
  perfect: string; // Partizip II (gegessen)
  zuinfinitive: string; // zu-Infinitiv (zu essen)
  withSein: boolean; // Auxiliary flag (haben vs. sein)
};
export type SpanishVerb = BaseVerb & {
  pronomial: boolean;
  impersonalPresent?: string;
  preterite: Conjugation; // Pretérito indefinido (comí)
  imperfect: Conjugation; // Pretérito imperfecto (comía)
  future: Conjugation; // Futuro simple (comeré)
  participle: string; // Participio (comido) - used with 'haber' for perfect tenses
};

export enum GenderedForm {
  Masculine = 'm',
  Feminine = 'f',
  Neuter = 'n',
  Plural = 'p',
  FemininePlural = 'fp'
}
export const toShortGenderedForm = (g: GenderedForm) => {
  switch (g) {
    case GenderedForm.Masculine:
      return 'Masc';
    case GenderedForm.Feminine:
      return 'Fem';
    case GenderedForm.Neuter:
      return 'Neut';
    case GenderedForm.Plural:
      return 'Plural';
    case GenderedForm.FemininePlural:
      return 'Fem. Plural';
  }
};

export const LanguageGenderedForms = {
  [LanguageCode.German]: [
    GenderedForm.Masculine,
    GenderedForm.Feminine,
    GenderedForm.Neuter,
    GenderedForm.Plural
  ],
  [LanguageCode.Spanish]: [
    GenderedForm.Masculine,
    GenderedForm.Feminine,
    GenderedForm.Plural,
    GenderedForm.FemininePlural
  ],
  [LanguageCode.English]: []
} as const;
export type GenderedForms<L extends LanguageCode = LanguageCode> =
  (typeof LanguageGenderedForms)[L][number];

export type Declension<L extends LanguageCode = LanguageCode> = {
  [key in Cases<L>]: {
    [key in GenderedForms<L>]: string | null;
  };
};

export enum DeclensionType {
  Strong = 'strong',
  Weak = 'weak',
  Mixed = 'mixed'
}
export const DeclensionTypes = Object.values(DeclensionType);

export enum Ending {
  E = 'e',
  Er = 'er',
  En = 'en',
  Em = 'em',
  Es = 'es'
}
export const Endings = Object.values(Ending);

export type BaseAdjective = WordBase & {
  comparative?: string; // DE: besser | ES: mejor (or omit if regular 'más + adj')
  superlative?: string; // DE: am besten | ES: óptimo / el mejor
  commonNouns?: string[];
};

export type GermanAdjective = BaseAdjective & {
  singularOnly: boolean;
  predicativeOnly: boolean; // e.g., 'egal', 'fertig' (never placed before a noun)
  notDeclinable: boolean; // e.g., 'lila', 'rosa' (no endings added)
  strong: Declension<LanguageCode.German>;
  weak: Declension<LanguageCode.German>;
  mixed: Declension<LanguageCode.German>;
};

export type SpanishAdjective = BaseAdjective & {
  invariable: boolean; // e.g., 'azul', 'inteligente' (same for masc/fem, or 'gratis' for all)
  apocopated?: string; // Shortened form before masc. singular nouns (e.g., 'bueno' -> 'buen', 'grande' -> 'gran')
  forms: Declension<LanguageCode.Spanish>;
};

export type LanguageWords = {
  [LanguageCode.German]: {
    [WordType.Noun]: GermanNoun;
    [WordType.Verb]: GermanVerb;
    [WordType.Adjective]: GermanAdjective;
  };
  [LanguageCode.Spanish]: {
    [WordType.Noun]: SpanishNoun;
    [WordType.Verb]: SpanishVerb;
    [WordType.Adjective]: SpanishAdjective;
  };
  [LanguageCode.English]: {
    [WordType.Noun]: BaseNoun<LanguageCode.English>;
    [WordType.Verb]: BaseVerb;
    [WordType.Adjective]: BaseAdjective;
  };
};

export type Noun = LanguageWords[LanguageCode][WordType.Noun];
export type Verb = LanguageWords[LanguageCode][WordType.Verb];
export type Adjective = LanguageWords[LanguageCode][WordType.Adjective];
export type LanguageWord<L extends LanguageCode = LanguageCode> =
  | LanguageWords[L][WordType.Noun]
  | LanguageWords[L][WordType.Verb]
  | LanguageWords[L][WordType.Adjective];

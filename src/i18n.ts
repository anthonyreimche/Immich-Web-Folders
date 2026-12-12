// Immich Web Folders — a Safelight extension.
// Copyright (C) 2026 Anthony Reimche. Licensed under the GNU GPL v3 or later;
// see LICENSE.

// How the extension's words reach the language in use: core's api.i18n.t,
// keyed by the English text. The words worked out apart from React (the
// client's errors, sizes) take the translator as an argument; without one they
// are English, with the plural forms locales/en.json gives, as core shows them.

import en from "../locales/en.json";

export type Values = Readonly<Record<string, string | number>>;
export type Translate = (key: string, values?: Values) => string;

/** A locale file's message: text, or one text per plural category. */
export type Message = string | ({ other: string } & Partial<Record<Intl.LDMLPluralRule, string>>);

/** Picks the plural form by `count` and fills `{name}` placeholders, as core does. */
export function formatMessage(message: Message, values: Values | undefined, language: string): string {
  const count = values?.count;
  const text =
    typeof message === "string"
      ? message
      : typeof count === "number"
        ? (message[new Intl.PluralRules(language).select(count)] ?? message.other)
        : message.other;
  return text.replace(/\{(\w+)\}/g, (token, name: string) => (values?.[name] === undefined ? token : String(values[name])));
}

const english: Readonly<Record<string, Message>> = en;

/** The extension's words in English. */
export const inEnglish: Translate = (key, values) => formatMessage(english[key] ?? key, values, "en");

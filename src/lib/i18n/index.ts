// Locale layer for Keeparium.
//
// A single UI locale drives the whole app: copy, dates, numbers, and units.
// The UI locale is a plain language code (en, es, fr, de, pt, id). Formatting
// may use a more specific regional tag when the browser supplies one, so a
// pt-PT visitor keeps European date and number conventions while reading the
// Portuguese copy.

import { derived, get, writable, type Readable, type Writable } from "svelte/store";
import { en, type MessageKey } from "./en";
import { es } from "./es";
import { fr } from "./fr";
import { de } from "./de";
import { pt } from "./pt";
import { id } from "./id";

export const LOCALES = ["en", "es", "fr", "de", "pt", "id"] as const;
export type Locale = (typeof LOCALES)[number];

/** Endonyms, which are never translated. */
export const LOCALE_NAMES: Record<Locale, string> = {
  en: "English",
  es: "Español",
  fr: "Français",
  de: "Deutsch",
  pt: "Português",
  id: "Bahasa Indonesia",
};

export const LOCALE_STORAGE_KEY = "keeparium.locale";

/** Keys that resolve to a plural form through Intl.PluralRules. Derived from
 *  the catalog itself, so `t("ledger.entries", { n })` type-checks while
 *  `t("ledger.title", { n })` does not. */
type OneKey = Extract<MessageKey, `${string}_one`>;
export type PluralKey = OneKey extends `${infer Base}_one` ? Base : never;
export type TranslateKey = MessageKey | PluralKey;

export type TranslateParams = Record<string, string | number>;
export type Translate = (key: TranslateKey, params?: TranslateParams) => string;

const CATALOGS: Record<Locale, Record<string, string>> = { en, es, fr, de, pt, id };

export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && (LOCALES as readonly string[]).includes(value);
}

/** Runtime guard for catalog keys, used when validating imported backups. */
export function isMessageKey(value: unknown): value is MessageKey {
  return typeof value === "string" && Object.prototype.hasOwnProperty.call(en, value);
}

function baseLanguage(tag: string): string {
  return tag.toLowerCase().split("-")[0];
}

function storedLocale(): Locale | null {
  try {
    const raw = localStorage.getItem(LOCALE_STORAGE_KEY);
    return isLocale(raw) ? raw : null;
  } catch {
    /* localStorage can be unavailable in private mode. */
    return null;
  }
}

/** Best match for the browser's language list, falling back to English. */
export function detectLocale(): Locale {
  if (typeof navigator === "undefined") return "en";
  const preferences = [navigator.language, ...(navigator.languages ?? [])];
  for (const tag of preferences) {
    if (typeof tag !== "string") continue;
    const base = baseLanguage(tag);
    if (isLocale(base)) return base;
  }
  return "en";
}

function initialLocale(): Locale {
  if (typeof window === "undefined") return "en";
  return storedLocale() ?? detectLocale();
}

export const locale: Writable<Locale> = writable<Locale>(initialLocale());

export function setLocale(next: Locale): void {
  locale.set(next);
  try {
    localStorage.setItem(LOCALE_STORAGE_KEY, next);
  } catch {
    /* Persistence is best-effort; the session still switches. */
  }
}

/** The regional tag used for Intl. Prefers the browser's own tag when it
 *  matches the chosen language, so regional conventions survive. */
export function formatLocale(ui: Locale = get(locale)): string {
  if (typeof navigator === "undefined") return ui;
  const preferences = [navigator.language, ...(navigator.languages ?? [])];
  for (const tag of preferences) {
    if (typeof tag === "string" && baseLanguage(tag) === ui) return tag;
  }
  return ui;
}

const numberFormats = new Map<string, Intl.NumberFormat>();
export function numberFormat(tag = formatLocale()): Intl.NumberFormat {
  let format = numberFormats.get(tag);
  if (!format) {
    format = new Intl.NumberFormat(tag);
    numberFormats.set(tag, format);
  }
  return format;
}

export function formatNumber(value: number, tag?: string): string {
  return numberFormat(tag).format(value);
}

function interpolate(template: string, params: TranslateParams | undefined, tag: string): string {
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (match, name: string) => {
    const value = params[name];
    if (value === undefined) return match;
    return typeof value === "number" ? formatNumber(value, tag) : value;
  });
}

function lookup(ui: Locale, key: TranslateKey, params: TranslateParams | undefined): string {
  const catalog = CATALOGS[ui];
  const direct = catalog[key];
  if (direct !== undefined) return direct;

  // Plural form: choose through the locale's own CLDR plural categories,
  // falling back to `other` for categories without a dedicated string.
  const count = params?.n;
  if (typeof count === "number") {
    const category = new Intl.PluralRules(ui).select(count);
    const exact = catalog[`${key}_${category}`];
    if (exact !== undefined) return exact;
    const other = catalog[`${key}_other`];
    if (other !== undefined) return other;
  }

  // A missing key should be visible in development, never silent.
  console.warn(`[keeparium] missing ${ui} translation for "${key}"`);
  return en[key as MessageKey] ?? key;
}

export function translate(ui: Locale, key: TranslateKey, params?: TranslateParams): string {
  return interpolate(lookup(ui, key, params), params, formatLocale(ui));
}

function makeTranslator(ui: Locale): Translate {
  return (key, params) => translate(ui, key, params);
}

/** Reactive translator: `$t("ledger.title")` in a component. */
export const t: Readable<Translate> = derived(locale, makeTranslator);

export { get };

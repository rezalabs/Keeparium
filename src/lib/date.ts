// Date helpers. All expiry values are stored as YYYY-MM-DD and treated as
// local-day values (no time, no timezone drift) so "expires today" is stable.
// Display goes through Intl, so no month names live in this file.

import { formatLocale, type Locale, type Translate } from "./i18n";

const MS_DAY = 86_400_000;

export function pad2(n: number): string {
  return n < 10 ? "0" + n : String(n);
}

export function toISODate(d: Date): string {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

export function todayISO(date: Date = new Date()): string {
  return toISODate(date);
}

export function parseISODate(iso: string): Date {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y ?? 1970, (m ?? 1) - 1, d ?? 1);
}

export function isValidISODate(iso: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return false;
  const d = parseISODate(iso);
  return toISODate(d) === iso;
}

function startOfDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

/** Whole days from `from` (default now) until the expiry day. Negative when past. */
export function daysUntil(iso: string, from: Date = new Date()): number {
  const target = startOfDay(parseISODate(iso));
  const base = startOfDay(from);
  return Math.round((target.getTime() - base.getTime()) / MS_DAY);
}

export function addDaysISO(iso: string, days: number): string {
  const d = parseISODate(iso);
  d.setDate(d.getDate() + days);
  return toISODate(d);
}

export function addDaysFromToday(days: number, from: Date = new Date()): string {
  const d = new Date(from);
  d.setDate(d.getDate() + days);
  return toISODate(d);
}

const dateFormats = new Map<string, Intl.DateTimeFormat>();

function dateFormat(ui: Locale, options: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
  const tag = formatLocale(ui);
  const cacheKey = `${tag}|${options.year ?? ""}|${options.month ?? ""}|${options.day ?? ""}`;
  let format = dateFormats.get(cacheKey);
  if (!format) {
    format = new Intl.DateTimeFormat(tag, options);
    dateFormats.set(cacheKey, format);
  }
  return format;
}

/** Full date, e.g. "14 Mar 2027" in English. */
export function formatDate(iso: string, ui: Locale): string {
  return dateFormat(ui, { day: "numeric", month: "short", year: "numeric" }).format(
    parseISODate(iso),
  );
}

export interface CountdownParts {
  /** Localized numeral for the countdown block, sign included ("2", "−3"). */
  count: string;
  /** Localized unit word for the countdown block ("days", "weeks", "months"). */
  unit: string;
}

const countdownFormats = new Map<string, Intl.NumberFormat>();

function countdownFormat(tag: string, unit: string): Intl.NumberFormat {
  const cacheKey = `${tag}|${unit}`;
  let format = countdownFormats.get(cacheKey);
  if (!format) {
    format = new Intl.NumberFormat(tag, { style: "unit", unit, unitDisplay: "long" });
    countdownFormats.set(cacheKey, format);
  }
  return format;
}

/**
 * The numeral and its unit for the countdown block. Days close to the date,
 * weeks in the middle distance, and months for anything far out, so a tin of
 * beans reads "2 days" and a passport reads "23 months" rather than "700".
 * The unit word is composed by Intl, so it is translated and pluralized by the
 * platform instead of by a catalog entry.
 */
export function countdownParts(
  iso: string,
  ui: Locale,
  from: Date = new Date(),
): CountdownParts {
  if (!isValidISODate(iso)) return { count: "—", unit: "" };

  const days = daysUntil(iso, from);
  const magnitude = Math.abs(days);

  let unit: string;
  let value: number;
  if (magnitude < 14) {
    unit = "day";
    value = days;
  } else if (magnitude < 60) {
    unit = "week";
    value = Math.round(days / 7);
  } else {
    unit = "month";
    value = Math.round(days / 30);
  }

  // formatToParts splits the localized numeral from the unit word, so the
  // numeral can be set at display size without losing the locale's own digits,
  // grouping, or minus sign.
  const parts = countdownFormat(formatLocale(ui), unit).formatToParts(value);
  const count = parts
    .filter((part) => part.type !== "unit" && part.type !== "literal")
    .map((part) => part.value)
    .join("");
  const unitText = parts.find((part) => part.type === "unit")?.value ?? unit;
  return { count, unit: unitText };
}

const relativeFormats = new Map<string, Intl.RelativeTimeFormat>();

function relativeFormat(ui: Locale): Intl.RelativeTimeFormat {
  const tag = formatLocale(ui);
  let format = relativeFormats.get(tag);
  if (!format) {
    format = new Intl.RelativeTimeFormat(tag, { numeric: "auto" });
    relativeFormats.set(tag, format);
  }
  return format;
}

/** Human urgency label driven by whole-day distance and the active language. */
export function relativeLabel(
  iso: string,
  ui: Locale,
  tr: Translate,
  from: Date = new Date(),
): string {
  const days = daysUntil(iso, from);
  if (days === 0) return tr("when.expiresToday");
  if (days === 1) return tr("when.expiresTomorrow");
  if (days === -1) return tr("when.expiredYesterday");

  const relative = relativeFormat(ui);
  const magnitude = Math.abs(days);
  if (magnitude < 14) {
    const phrase = relative.format(days, "day");
    return days > 0 ? tr("when.expiresIn", { relative: phrase }) : tr("when.expiredAgo", { relative: phrase });
  }
  if (magnitude < 60) {
    const weeks = Math.round(days / 7);
    const phrase = relative.format(weeks, "week");
    return days > 0 ? tr("when.expiresIn", { relative: phrase }) : tr("when.expiredAgo", { relative: phrase });
  }
  const months = Math.round(days / 30);
  const phrase = relative.format(months, "month");
  return days > 0 ? tr("when.expiresIn", { relative: phrase }) : tr("when.expiredAgo", { relative: phrase });
}

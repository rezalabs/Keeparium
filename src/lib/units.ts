// Units for quantities.
//
// Countable containers become localized nouns with CLDR plural forms, and the
// number is composed in front of them. Measurable units use the CLDR unit list
// through Intl.NumberFormat, so "2 kg" reads correctly in every locale without
// any string of our own.

import { formatLocale, formatNumber, type PluralKey, type Translate } from "./i18n";

export const UNIT_KEYS = [
  "piece",
  "pack",
  "box",
  "bottle",
  "can",
  "jar",
  "dozen",
  "gram",
  "kilogram",
  "milliliter",
  "liter",
  "ounce",
  "pound",
  "fluidOunce",
] as const;

export type UnitKey = (typeof UNIT_KEYS)[number];

export const DEFAULT_UNIT: UnitKey = "piece";

type UnitSpec =
  | { kind: "countable"; key: PluralKey }
  | { kind: "measured"; cldr: string };

const UNIT_SPEC: Record<UnitKey, UnitSpec> = {
  piece: { kind: "countable", key: "unit.piece" },
  pack: { kind: "countable", key: "unit.pack" },
  box: { kind: "countable", key: "unit.box" },
  bottle: { kind: "countable", key: "unit.bottle" },
  can: { kind: "countable", key: "unit.can" },
  jar: { kind: "countable", key: "unit.jar" },
  dozen: { kind: "countable", key: "unit.dozen" },
  gram: { kind: "measured", cldr: "gram" },
  kilogram: { kind: "measured", cldr: "kilogram" },
  milliliter: { kind: "measured", cldr: "milliliter" },
  liter: { kind: "measured", cldr: "liter" },
  ounce: { kind: "measured", cldr: "ounce" },
  pound: { kind: "measured", cldr: "pound" },
  fluidOunce: { kind: "measured", cldr: "fluid-ounce" },
};

export function isUnitKey(value: unknown): value is UnitKey {
  return typeof value === "string" && (UNIT_KEYS as readonly string[]).includes(value);
}

const measuredFormats = new Map<string, Intl.NumberFormat | null>();

/** Cached unit formatter, or null where the engine lacks unit formatting. */
function measuredFormat(tag: string, unit: string): Intl.NumberFormat | null {
  const cacheKey = `${tag}|${unit}`;
  const cached = measuredFormats.get(cacheKey);
  if (cached !== undefined) return cached;

  let format: Intl.NumberFormat | null = null;
  try {
    format = new Intl.NumberFormat(tag, {
      style: "unit",
      unit,
      unitDisplay: "short",
    });
  } catch {
    // Engines without CLDR unit formatting fall back to the raw identifier.
    format = null;
  }
  measuredFormats.set(cacheKey, format);
  return format;
}

/** Quantity plus unit, formatted for the active locale. */
export function formatQuantity(
  quantity: number,
  unit: UnitKey | undefined,
  tr: Translate,
): string {
  if (!unit) return formatNumber(quantity);

  const spec = UNIT_SPEC[unit];
  if (spec.kind === "measured") {
    const format = measuredFormat(formatLocale(), spec.cldr);
    if (format) return format.format(quantity);
    return `${formatNumber(quantity)} ${spec.cldr}`;
  }

  return `${formatNumber(quantity)} ${tr(spec.key, { n: quantity })}`;
}

/** Standalone unit label for the unit picker, with no number attached. */
export function unitLabel(unit: UnitKey, tr: Translate): string {
  const spec = UNIT_SPEC[unit];
  if (spec.kind === "measured") {
    const format = measuredFormat(formatLocale(), spec.cldr);
    if (!format) return spec.cldr;
    const parts = format.formatToParts(1);
    return parts.find((part) => part.type === "unit")?.value ?? spec.cldr;
  }
  return tr(`${spec.key}_one`);
}

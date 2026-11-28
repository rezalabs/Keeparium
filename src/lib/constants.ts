// App-level constants. User-facing strings live in the i18n catalogs; what
// remains here is identity, storage keys, and option tables that carry message
// keys rather than text.

import type { MessageKey } from "./i18n/en";
import type { SortKey } from "./types";

export const APP_NAME = "Keeparium";
export const APP_VERSION = "0.1.0";

/** Astro reports a sub-path base without a trailing slash ("/Keeparium") and
 *  the root as "/", so every URL built from the base starts from this form. */
export const APP_BASE = import.meta.env.BASE_URL.replace(/\/?$/, "/");

export const THEME_STORAGE_KEY = "keeparium.theme";

export interface DatePreset {
  key: MessageKey;
  days: number;
}

export const DATE_PRESETS: DatePreset[] = [
  { key: "form.preset3d", days: 3 },
  { key: "form.preset1w", days: 7 },
  { key: "form.preset2w", days: 14 },
  { key: "form.preset1m", days: 30 },
  { key: "form.preset3m", days: 90 },
  { key: "form.preset6m", days: 182 },
  { key: "form.preset1y", days: 365 },
];

export interface SoonOption {
  key: MessageKey;
  value: number;
}

export const SOON_RANGE: SoonOption[] = [
  { key: "soon.3d", value: 3 },
  { key: "soon.1w", value: 7 },
  { key: "soon.2w", value: 14 },
  { key: "soon.3w", value: 21 },
  { key: "soon.1m", value: 30 },
];

export const SORT_KEYS: SortKey[] = ["soonest", "newest", "name"];

export const SORT_LABEL_KEYS: Record<SortKey, MessageKey> = {
  soonest: "sort.soonest",
  newest: "sort.newest",
  name: "sort.name",
};

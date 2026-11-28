// Core domain types for Keeparium.

import type { MessageKey } from "./i18n/en";
import type { UnitKey } from "./units";

export type StatusKey = "expired" | "soon" | "fresh";

export type ThemePref = "auto" | "light" | "dark";
export type SortKey = "soonest" | "newest" | "name";
export type StatusFilter = "all" | StatusKey;

export interface Category {
  id?: number;
  /** Canonical name. Built-in categories also carry nameKey; custom ones do not. */
  name: string;
  /** Catalog key for a built-in category label. */
  nameKey?: MessageKey;
  color: string; // hex, e.g. "#2f6b63"
  icon: string; // one of IconName, stored as a string because it round-trips through IndexedDB
  builtIn?: boolean;
  order?: number;
}

export interface Item {
  id?: number;
  name: string;
  expiryDate: string; // YYYY-MM-DD, local-day semantics
  categoryId: number;
  quantity?: number;
  unit?: UnitKey;
  location?: string;
  notes?: string;
  createdAt: number;
  updatedAt: number;
}

export interface Settings {
  id: string; // always "app"
  soonDays: number; // 1..60
  theme: ThemePref;
  defaultSort: SortKey;
  notificationsEnabled: boolean;
}

/** An Item decorated with computed display fields. */
export interface EnrichedItem extends Item {
  days: number; // whole days until expiry; negative when expired
  status: StatusKey;
  category?: Category;
}

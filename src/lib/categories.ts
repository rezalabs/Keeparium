// Built-in category seeds. Built-in labels are resolved from the catalog
// through nameKey, so they follow the active language; the stored `name` stays
// as the canonical, untranslated identifier used for de-duplication on import.

import type { Category } from "./types";
import type { MessageKey } from "./i18n/en";
import type { Translate } from "./i18n";

export interface CategorySeed {
  name: string;
  nameKey: MessageKey;
  color: string;
  icon: string;
  order: number;
}

export const DEFAULT_CATEGORY_SEEDS: CategorySeed[] = [
  { name: "Food", nameKey: "category.food", color: "#2f6b63", icon: "apple", order: 0 },
  {
    name: "Beverages",
    nameKey: "category.beverages",
    color: "#3c5a86",
    icon: "glass-water",
    order: 1,
  },
  { name: "Medicine", nameKey: "category.medicine", color: "#7a4560", icon: "pill", order: 2 },
  {
    name: "Cosmetics",
    nameKey: "category.cosmetics",
    color: "#5c5090",
    icon: "spray-can",
    order: 3,
  },
  {
    name: "Documents",
    nameKey: "category.documents",
    color: "#7d6a3a",
    icon: "file-text",
    order: 4,
  },
  { name: "Other", nameKey: "category.other", color: "#5f6a5a", icon: "box", order: 5 },
];

/** Localized label for a category; custom categories keep their own name. */
export function categoryLabel(category: Category, tr: Translate): string {
  return category.nameKey ? tr(category.nameKey) : category.name;
}

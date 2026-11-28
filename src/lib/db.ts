import Dexie, { type Table } from "dexie";
import type { Category, Item, Settings } from "./types";
import { DEFAULT_CATEGORY_SEEDS } from "./categories";
import { isMessageKey } from "./i18n";
import { isUnitKey } from "./units";
import { isValidISODate } from "./date";
import { ICONS, type IconName } from "./icons";

const DB_NAME = "keeparium";
const BACKUP_APP = "keeparium";
const BACKUP_VERSION = 1;

/** A category imported without a usable colour or glyph gets these. */
const FALLBACK_COLOR = "#5f6a5a";
const FALLBACK_ICON: IconName = "box";

/** The built-in category that receives an imported entry whose own category is
 *  not defined by its backup. */
const FALLBACK_CATEGORY_KEY = "category.other";

export const DEFAULT_SETTINGS: Settings = {
  id: "app",
  soonDays: 7,
  theme: "auto",
  defaultSort: "soonest",
  notificationsEnabled: false,
};

class KeepariumDB extends Dexie {
  items!: Table<Item, number>;
  categories!: Table<Category, number>;
  settings!: Table<Settings, string>;

  constructor() {
    super(DB_NAME);
    this.version(1).stores({
      // ++id auto-increments; the rest are queryable indexes.
      items: "++id, expiryDate, categoryId, createdAt, name",
      categories: "++id, &name",
      settings: "id",
    });
  }
}

export const db = new KeepariumDB();

/** Raised when an imported file is not a Keeparium backup. Carries no message
 *  text so the UI can render a localized explanation. */
export class BackupFormatError extends Error {
  constructor() {
    super("keeparium:backup-format");
    this.name = "BackupFormatError";
  }
}

let seeded = false;

/** Seed default categories + settings on first run. Idempotent and safe to retry. */
export async function ensureSeed(): Promise<void> {
  if (seeded) return;
  await db.transaction("rw", db.categories, db.settings, async () => {
    const categoryCount = await db.categories.count();
    if (categoryCount === 0) {
      await db.categories.bulkAdd(
        DEFAULT_CATEGORY_SEEDS.map((seed) => ({ ...seed, builtIn: true })),
      );
    }
    const existing = await db.settings.get("app");
    if (!existing) {
      await db.settings.put({ ...DEFAULT_SETTINGS });
    }
  });
  seeded = true;
}

// Item CRUD

export async function putItem(item: Item): Promise<number> {
  const now = Date.now();
  // Exactly the documented fields are stored. A caller may hold an item
  // decorated with computed display fields, and none of those belong in the
  // database.
  const record: Item = {
    id: item.id,
    name: item.name,
    expiryDate: item.expiryDate,
    categoryId: item.categoryId,
    quantity: item.quantity,
    unit: item.unit,
    location: item.location,
    notes: item.notes,
    createdAt: item.createdAt ?? now,
    updatedAt: now,
  };
  return (await db.items.put(record)) as number;
}

export async function deleteItem(id: number): Promise<void> {
  await db.items.delete(id);
}

// Settings

export async function saveSettings(patch: Partial<Settings>): Promise<void> {
  const current = (await db.settings.get("app")) ?? { ...DEFAULT_SETTINGS };
  await db.settings.put({ ...current, ...patch, id: "app" });
}

// Backup

export interface BackupFile {
  app: string;
  version: number;
  exportedAt: string;
  categories: Category[];
  items: Item[];
  settings: Settings;
}

export async function exportBackup(): Promise<BackupFile> {
  const [categories, items, settings] = await Promise.all([
    db.categories.toArray(),
    db.items.toArray(),
    db.settings.get("app"),
  ]);
  return {
    app: BACKUP_APP,
    version: BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    categories,
    items,
    settings: settings ?? { ...DEFAULT_SETTINGS },
  };
}

// Backup validation
// An imported file is untrusted input, so every field is checked before it
// reaches the database. Unknown fields are dropped rather than copied through.

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function optionalString(value: unknown): string | undefined {
  return typeof value === "string" && value.trim() !== "" ? value : undefined;
}

/** Category colours are rendered in a style attribute, so only a plain hex
 *  colour is accepted; anything else is replaced rather than passed through. */
function isHexColor(value: unknown): value is string {
  return typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value);
}

function isIconName(value: unknown): value is IconName {
  return typeof value === "string" && Object.prototype.hasOwnProperty.call(ICONS, value);
}

interface ImportedCategory {
  oldId: number | undefined;
  category: Category;
}

function asCategories(value: unknown): ImportedCategory[] {
  if (!Array.isArray(value)) return [];
  const out: ImportedCategory[] = [];
  for (const entry of value) {
    if (!isRecord(entry)) continue;
    const name = optionalString(entry.name);
    if (!name) continue;
    out.push({
      oldId: typeof entry.id === "number" ? entry.id : undefined,
      category: {
        name,
        nameKey: isMessageKey(entry.nameKey) ? entry.nameKey : undefined,
        color: isHexColor(entry.color) ? entry.color : FALLBACK_COLOR,
        icon: isIconName(entry.icon) ? entry.icon : FALLBACK_ICON,
        builtIn: entry.builtIn === true,
        order: typeof entry.order === "number" ? entry.order : undefined,
      },
    });
  }
  return out;
}

function asItems(value: unknown): Item[] {
  if (!Array.isArray(value)) return [];
  const now = Date.now();
  const out: Item[] = [];
  for (const entry of value) {
    if (!isRecord(entry)) continue;
    const name = optionalString(entry.name);
    const expiryDate = optionalString(entry.expiryDate);
    if (!name || !expiryDate || !isValidISODate(expiryDate)) continue;
    if (typeof entry.categoryId !== "number") continue;

    const quantity =
      typeof entry.quantity === "number" && Number.isFinite(entry.quantity)
        ? entry.quantity
        : undefined;

    out.push({
      name,
      expiryDate,
      categoryId: entry.categoryId,
      quantity,
      unit: quantity !== undefined && isUnitKey(entry.unit) ? entry.unit : undefined,
      location: optionalString(entry.location),
      notes: optionalString(entry.notes),
      createdAt: typeof entry.createdAt === "number" ? entry.createdAt : now,
      updatedAt: now,
    });
  }
  return out;
}

function asSettings(value: unknown): Settings | null {
  if (!isRecord(value)) return null;
  return {
    id: "app",
    soonDays:
      typeof value.soonDays === "number" && value.soonDays > 0 && value.soonDays <= 60
        ? value.soonDays
        : DEFAULT_SETTINGS.soonDays,
    theme:
      value.theme === "light" || value.theme === "dark" || value.theme === "auto"
        ? value.theme
        : DEFAULT_SETTINGS.theme,
    defaultSort:
      value.defaultSort === "newest" ||
      value.defaultSort === "name" ||
      value.defaultSort === "soonest"
        ? value.defaultSort
        : DEFAULT_SETTINGS.defaultSort,
    notificationsEnabled: value.notificationsEnabled === true,
  };
}

/** The id of the built-in "Other" category, created from its seed when absent.
 *  Must run inside the import transaction; `nameToId` is the lower-cased name
 *  index that the transaction maintains. */
async function ensureFallbackCategory(nameToId: Map<string, number>): Promise<number> {
  const seed = DEFAULT_CATEGORY_SEEDS.find((candidate) => candidate.nameKey === FALLBACK_CATEGORY_KEY);
  if (!seed) throw new Error("keeparium: fallback category seed is missing");
  const key = seed.name.toLowerCase();
  const existingId = nameToId.get(key);
  if (existingId !== undefined) return existingId;
  const id = (await db.categories.add({ ...seed, builtIn: true })) as number;
  nameToId.set(key, id);
  return id;
}

/**
 * Merge a backup into the current ledger. Categories are de-duplicated by the
 * canonical name (the name index is unique), and an old-id to new-id map keeps
 * every imported entry pointing at the right category. An entry whose category
 * the backup does not define is filed under "Other".
 */
export async function importBackup(
  data: unknown,
): Promise<{ items: number; categories: number }> {
  if (!isRecord(data) || data.app !== BACKUP_APP) {
    throw new BackupFormatError();
  }

  const importedCategories = asCategories(data.categories);
  const items = asItems(data.items);
  const importedSettings = asSettings(data.settings);

  await db.transaction("rw", db.categories, db.items, db.settings, async () => {
    const existing = await db.categories.toArray();
    const nameToId = new Map(existing.map((c) => [c.name.toLowerCase(), c.id as number]));
    const oldToNew = new Map<number, number>();

    for (const { oldId, category } of importedCategories) {
      const key = category.name.toLowerCase();
      let newId = nameToId.get(key);
      if (newId === undefined) {
        newId = (await db.categories.add(category)) as number;
        nameToId.set(key, newId);
      }
      if (oldId !== undefined) oldToNew.set(oldId, newId);
    }

    // Imported entries carry no ids of their own; only their category reference
    // is remapped. A reference the backup's category list does not define would
    // otherwise point at whichever local category happens to share the number,
    // so such an entry is filed under the fallback category instead.
    let fallbackId: number | undefined;
    for (const item of items) {
      let categoryId = oldToNew.get(item.categoryId);
      if (categoryId === undefined) {
        fallbackId ??= await ensureFallbackCategory(nameToId);
        categoryId = fallbackId;
      }
      await db.items.add({ ...item, categoryId });
    }

    if (importedSettings) {
      await db.settings.put(importedSettings);
    }
  });

  return { items: items.length, categories: importedCategories.length };
}

export async function clearAllData(): Promise<void> {
  await db.transaction("rw", db.items, db.categories, db.settings, async () => {
    await Promise.all([db.items.clear(), db.categories.clear()]);
    await db.settings.put({ ...DEFAULT_SETTINGS });
  });
  seeded = false;
  await ensureSeed();
}

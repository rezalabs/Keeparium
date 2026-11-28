// Reactive stores backed by Dexie liveQuery. Subscribing on the client keeps
// every component in sync with IndexedDB without manual refresh calls.

import { readable, type Readable } from "svelte/store";
import { liveQuery } from "dexie";
import { db, ensureSeed, DEFAULT_SETTINGS } from "./db";
import { todayISO } from "./date";
import type { Category, Item, Settings } from "./types";

function live<T>(querier: () => Promise<T> | T, initial: T): Readable<T> {
  return readable<T>(initial, (set) => {
    const sub = liveQuery(querier).subscribe(set);
    return () => sub.unsubscribe();
  });
}

/** Resolves to true once the database is seeded and ready. */
export const ready = readable<boolean>(false, (set) => {
  let cancelled = false;
  ensureSeed()
    .then(() => {
      if (!cancelled) set(true);
    })
    .catch((err) => {
      console.error("[keeparium] failed to open the ledger database", err);
    });
  return () => {
    cancelled = true;
  };
});

export const items: Readable<Item[]> = live(() => db.items.toArray(), []);

export const categories: Readable<Category[]> = live(async () => {
  const list = await db.categories.toArray();
  return [...list].sort(
    (a, b) => (a.order ?? 99) - (b.order ?? 99) || a.name.localeCompare(b.name),
  );
}, []);

export const settings: Readable<Settings> = live(async () => {
  return (await db.settings.get("app")) ?? { ...DEFAULT_SETTINGS };
}, { ...DEFAULT_SETTINGS });

/** The current day as YYYY-MM-DD; refreshed on focus and every minute so
 *  statuses (fresh/soon/expired) stay correct across midnight. */
export const today: Readable<string> = readable<string>(todayISO(), (set) => {
  const update = () => set(todayISO());
  const interval = typeof setInterval === "function" ? setInterval(update, 60_000) : null;
  if (typeof document !== "undefined") {
    document.addEventListener("visibilitychange", update);
  }
  if (typeof window !== "undefined") {
    window.addEventListener("focus", update);
  }
  return () => {
    if (interval) clearInterval(interval);
    if (typeof document !== "undefined") {
      document.removeEventListener("visibilitychange", update);
    }
    if (typeof window !== "undefined") {
      window.removeEventListener("focus", update);
    }
  };
});

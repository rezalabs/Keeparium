<script lang="ts">
  import { untrack } from "svelte";
  import { get } from "svelte/store";
  import {
    categories as categoriesStore,
    items as itemsStore,
    ready,
    settings as settingsStore,
    today,
  } from "../lib/stores";
  import { deleteItem, putItem, saveSettings } from "../lib/db";
  import { getStatus } from "../lib/status";
  import { daysUntil, formatDate, parseISODate } from "../lib/date";
  import { applyTheme, prefersDark } from "../lib/theme";
  import { toast } from "../lib/toast";
  import { shareText } from "../lib/share";
  import { notifyUrgentDigest, permissionState } from "../lib/notifications";
  import { categoryLabel } from "../lib/categories";
  import { APP_NAME } from "../lib/constants";
  import { formatLocale, locale, t } from "../lib/i18n";
  import Header from "./Header.svelte";
  import StatsBar from "./StatsBar.svelte";
  import FilterBar from "./FilterBar.svelte";
  import ItemCard from "./ItemCard.svelte";
  import ItemForm from "./ItemForm.svelte";
  import ConfirmDialog from "./ConfirmDialog.svelte";
  import SettingsView from "./SettingsView.svelte";
  import EmptyState from "./EmptyState.svelte";
  import ToastHost from "./ToastHost.svelte";
  import Icon from "./Icon.svelte";
  import type { EnrichedItem, Item, SortKey, StatusFilter, ThemePref } from "../lib/types";

  let view = $state<"list" | "settings">("list");
  let query = $state("");
  let statusFilter = $state<StatusFilter>("all");
  let categoryFilter = $state<string>("all");
  let sort = $state<SortKey>("soonest");

  let formOpen = $state(false);
  let editing = $state<Item | null>(null);
  // A record read back from the database always has its id, which the delete
  // and undo paths need.
  type PendingDelete = Item & { id: number };
  let pendingDelete = $state<PendingDelete | null>(null);

  let scrolled = $state(false);
  let systemDark = $state(prefersDark());

  const settings = $derived($settingsStore);
  const cats = $derived($categoriesStore);
  const soonDays = $derived(settings.soonDays);
  const effective = $derived(
    settings.theme === "auto" ? (systemDark ? "dark" : "light") : settings.theme,
  );
  const categoryById = $derived(new Map(cats.map((category) => [category.id as number, category])));

  const enriched = $derived.by(() => {
    const now = parseISODate($today);
    return $itemsStore.map((entry) => {
      const days = daysUntil(entry.expiryDate, now);
      return {
        ...entry,
        days,
        status: getStatus(days, soonDays),
        category: categoryById.get(entry.categoryId),
      };
    });
  });

  const stats = $derived.by(() => {
    const counts = { all: enriched.length, expired: 0, soon: 0, fresh: 0 };
    for (const entry of enriched) counts[entry.status]++;
    return counts;
  });

  const visible = $derived.by(() => {
    const needle = query.trim().toLowerCase();
    let list = enriched;

    if (statusFilter !== "all") list = list.filter((entry) => entry.status === statusFilter);
    if (categoryFilter !== "all") {
      list = list.filter((entry) => String(entry.categoryId) === categoryFilter);
    }
    if (needle) {
      list = list.filter((entry) => {
        const categoryName = entry.category ? categoryLabel(entry.category, $t) : "";
        return (
          entry.name.toLowerCase().includes(needle) ||
          (entry.location?.toLowerCase().includes(needle) ?? false) ||
          (entry.notes?.toLowerCase().includes(needle) ?? false) ||
          categoryName.toLowerCase().includes(needle)
        );
      });
    }

    const sorted = [...list];
    switch (sort) {
      case "newest":
        sorted.sort((a, b) => b.createdAt - a.createdAt);
        break;
      case "name":
        sorted.sort((a, b) => a.name.localeCompare(b.name, formatLocale($locale)));
        break;
      default:
        sorted.sort((a, b) => a.days - b.days);
        break;
    }
    return sorted;
  });

  const hasEntries = $derived(enriched.length > 0);
  // While a dialog is open the page behind it is inert: it can neither be
  // focused nor reached by assistive technology, which is what makes the
  // dimmed background honest rather than only decorative.
  const modalOpen = $derived(formOpen || pendingDelete !== null);

  // Actions

  function openAdd() {
    editing = null;
    formOpen = true;
  }

  function openEdit(entry: EnrichedItem) {
    editing = entry;
    formOpen = true;
  }

  async function handleSave(record: Item) {
    const isNew = record.id == null;
    try {
      await putItem(record);
    } catch {
      // Keep the sheet open so the typed values are not lost.
      toast.error($t("toast.saveFailed"));
      return;
    }
    formOpen = false;
    editing = null;
    toast.success(isNew ? $t("toast.added", { name: record.name }) : $t("toast.saved"));
  }

  function deleteFromForm(entry: Item) {
    if (entry.id === undefined) return;
    formOpen = false;
    editing = null;
    pendingDelete = { ...entry, id: entry.id };
  }

  async function confirmDelete() {
    if (!pendingDelete) return;
    const snapshot = pendingDelete;
    try {
      await deleteItem(snapshot.id);
    } catch {
      toast.error($t("toast.saveFailed"));
      return;
    }
    pendingDelete = null;

    toast.success($t("toast.deleted", { name: snapshot.name }), {
      action: {
        label: $t("toast.undo"),
        run: async () => {
          try {
            await putItem(snapshot);
          } catch {
            toast.error($t("toast.saveFailed"));
            return;
          }
          toast.info($t("toast.restored", { name: snapshot.name }));
        },
      },
    });
  }

  async function handleShare(entry: Item) {
    const text = $t("share.text", {
      name: entry.name,
      date: formatDate(entry.expiryDate, $locale),
    });
    const result = await shareText(text, APP_NAME);
    if (result === "copied") toast.info($t("toast.copied"));
    else if (result === "unsupported") toast.error($t("toast.shareUnsupported"));
  }

  function clearFilters() {
    query = "";
    statusFilter = "all";
    categoryFilter = "all";
  }

  function toggleSettings() {
    view = view === "settings" ? "list" : "settings";
  }

  const THEME_CYCLE: ThemePref[] = ["auto", "light", "dark"];

  async function cycleTheme() {
    const index = THEME_CYCLE.indexOf(settings.theme);
    const next = THEME_CYCLE[(index + 1) % THEME_CYCLE.length] ?? "auto";
    applyTheme(next);
    try {
      await saveSettings({ theme: next });
    } catch {
      toast.error($t("toast.saveFailed"));
    }
  }

  // Effects

  $effect(() => {
    const onScroll = () => {
      scrolled = window.scrollY > 8;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  });

  $effect(() => {
    applyTheme(settings.theme);
  });

  // The document language and title follow the chosen locale, so assistive
  // technology and the browser tab stay correct after a switch.
  $effect(() => {
    document.documentElement.lang = $locale;
    document.title = $t("meta.title");
  });

  $effect(() => {
    // The boot splash lives in index.astro; remove it once the app mounts.
    const boot = document.getElementById("boot");
    if (!boot) return;
    boot.classList.add("gone");
    const timer = setTimeout(() => boot.remove(), 340);
    return () => clearTimeout(timer);
  });

  $effect(() => {
    if (settings.theme !== "auto") return;
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const handler = () => {
      systemDark = media.matches;
      applyTheme("auto");
    };
    systemDark = media.matches;
    media.addEventListener("change", handler);
    return () => media.removeEventListener("change", handler);
  });

  // Fire a one-time digest of urgent entries once the database is ready and
  // reminders are on. untrack keeps this from re-running on every data change.
  $effect(() => {
    if (!$ready) return;
    untrack(() => {
      const current = $settingsStore;
      if (!current.notificationsEnabled || permissionState() !== "granted") return;
      const urgent = $itemsStore.filter(
        (entry) => getStatus(daysUntil(entry.expiryDate), current.soonDays) !== "fresh",
      );
      if (urgent.length) void notifyUrgentDigest(urgent, get(t));
    });
  });
</script>

<Header
  {view}
  onToggleSettings={toggleSettings}
  onAdd={openAdd}
  themePref={settings.theme}
  {effective}
  onCycleTheme={cycleTheme}
  {scrolled}
  inert={modalOpen}
/>

<main class="main" class:main--dimmed={formOpen} inert={modalOpen}>
  {#if view === "settings"}
    <SettingsView {settings} />
  {:else if !$ready}
    <div class="skeleton" aria-hidden="true">
      {#each Array(4) as _, index (index)}
        <div class="skeleton__card">
          <span class="skeleton__stub"></span>
          <span class="skeleton__lines">
            <span class="skeleton__line skeleton__line--a"></span>
            <span class="skeleton__line skeleton__line--b"></span>
          </span>
        </div>
      {/each}
    </div>
  {:else}
    <section class="ledger">
      <div class="ledger__head">
        <h1 class="ledger__title">{$t("ledger.title")}</h1>
      </div>

      {#if hasEntries}
        <div class="ledger__sticky">
          <StatsBar {stats} active={statusFilter} onSelect={(filter) => (statusFilter = filter)} />
        </div>
        <div class="ledger__toolbar">
          <FilterBar
            {query}
            onQuery={(value) => (query = value)}
            categories={cats}
            {categoryFilter}
            onCategory={(value) => (categoryFilter = value)}
            {sort}
            onSort={(value) => (sort = value)}
          />
        </div>
      {/if}

      {#if visible.length === 0}
        {#if !hasEntries}
          <EmptyState
            icon="sprout"
            title={$t("empty.ledgerTitle")}
            body={$t("empty.ledgerBody")}
          >
            {#snippet action()}
              <button type="button" class="btn btn--primary" onclick={openAdd}>
                <Icon name="plus" size={17} stroke={2.5} /> {$t("empty.ledgerAction")}
              </button>
            {/snippet}
          </EmptyState>
        {:else}
          <EmptyState
            icon="search"
            title={$t("empty.matchesTitle")}
            body={$t("empty.matchesBody")}
          >
            {#snippet action()}
              <button type="button" class="btn" onclick={clearFilters}>
                {$t("empty.clearFilters")}
              </button>
            {/snippet}
          </EmptyState>
        {/if}
      {:else}
        <ul class="ledger__entries" aria-label={$t("list.label")}>
          {#each visible as entry (entry.id as number)}
            <ItemCard item={entry} {soonDays} onEdit={openEdit} />
          {/each}
        </ul>
      {/if}
    </section>
  {/if}
</main>

{#if view === "list" && hasEntries}
  <div class="dock" inert={modalOpen}>
    <button type="button" class="btn btn--primary dock__button" onclick={openAdd}>
      <Icon name="plus" size={18} stroke={2.5} />
      {$t("action.addEntry")}
    </button>
  </div>
{/if}

{#if formOpen}
  <ItemForm
    item={editing}
    categories={cats}
    onSave={handleSave}
    onClose={() => {
      formOpen = false;
      editing = null;
    }}
    onDelete={deleteFromForm}
    onShare={handleShare}
  />
{/if}

{#if pendingDelete}
  <ConfirmDialog
    title={$t("confirm.deleteTitle")}
    message={$t("confirm.deleteMessage", { name: pendingDelete.name })}
    icon="trash"
    danger
    confirmLabel={$t("confirm.deleteConfirm")}
    onConfirm={confirmDelete}
    onClose={() => (pendingDelete = null)}
  />
{/if}

<ToastHost />

<style>
  .main {
    max-width: var(--container);
    margin: 0 auto;
    padding: 0 var(--gutter) 7rem;
    transition: opacity var(--t-base) var(--ease);
  }

  .main--dimmed {
    opacity: 0.45;
  }

  .ledger {
    display: flex;
    flex-direction: column;
  }

  .ledger__head {
    padding: var(--s-7) 0 var(--s-4);
  }

  .ledger__title {
    font-size: clamp(var(--fs-xl), 5vw, var(--fs-2xl));
    font-stretch: var(--stretch-title);
    font-weight: var(--fw-heavy);
    letter-spacing: var(--tracking-title);
  }

  /* The status bar stays under the header while the list scrolls, so the
     filter is always one tap away on a long ledger. Its opaque canvas hides
     the entries passing beneath it. */
  .ledger__sticky {
    position: sticky;
    top: var(--header-h);
    z-index: var(--z-sticky);
    margin-bottom: var(--s-2);
    padding: var(--s-2) 0;
    background: var(--canvas);
  }

  .ledger__toolbar {
    padding-bottom: var(--s-4);
  }

  .ledger__entries {
    list-style: none;
    padding: 0;
    margin: 0;
    display: flex;
    flex-direction: column;
    gap: var(--s-2);
  }

  .dock {
    position: fixed;
    left: 0;
    right: 0;
    bottom: 0;
    z-index: var(--z-dock);
    display: flex;
    justify-content: center;
    padding: var(--s-3) var(--gutter) calc(var(--s-3) + env(safe-area-inset-bottom, 0px));
    background: var(--canvas);
    border-top: 1px solid var(--line);
  }

  .dock__button {
    width: 100%;
    max-width: 26rem;
  }

  .skeleton {
    display: flex;
    flex-direction: column;
    gap: var(--s-2);
    padding-top: var(--s-7);
  }

  .skeleton__card {
    display: grid;
    grid-template-columns: var(--stub-w) minmax(0, 1fr);
    min-height: 6.5rem;
    background: var(--surface);
    border: 1px solid var(--line);
    border-radius: var(--r-md);
    box-shadow: var(--shadow-foot);
    overflow: hidden;
  }

  .skeleton__stub {
    background: var(--surface-3);
    animation: pulse 1.5s var(--ease) infinite;
  }

  .skeleton__lines {
    display: flex;
    flex-direction: column;
    gap: var(--s-3);
    justify-content: center;
    padding: var(--s-4);
  }

  .skeleton__line {
    height: 12px;
    border-radius: var(--r-sm);
    background: var(--surface-3);
    animation: pulse 1.5s var(--ease) infinite;
  }

  .skeleton__line--a {
    width: 56%;
  }

  .skeleton__line--b {
    width: 34%;
  }

  @keyframes pulse {
    0%,
    100% {
      opacity: 1;
    }
    50% {
      opacity: 0.5;
    }
  }

  @media (max-width: 639px) {
    .ledger__head {
      padding: var(--s-5) 0 var(--s-2);
    }

    .ledger__toolbar {
      padding-bottom: var(--s-3);
    }
  }

  @media (min-width: 640px) {
    .dock {
      display: none;
    }

    .main {
      padding-bottom: var(--s-8);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .main {
      transition: none;
    }
  }
</style>

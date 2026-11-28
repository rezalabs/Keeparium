<script lang="ts">
  import { t } from "../lib/i18n";
  import type { MessageKey } from "../lib/i18n/en";
  import type { StatusFilter } from "../lib/types";

  // The status bar doubles as the ledger's headline and its filter. Each count
  // is painted in its status hue, so the numbers alone show the ledger's health
  // before anything is read.
  interface Stats {
    all: number;
    expired: number;
    soon: number;
    fresh: number;
  }

  let {
    stats,
    active,
    onSelect,
  }: { stats: Stats; active: StatusFilter; onSelect: (filter: StatusFilter) => void } = $props();

  // The strong hue of each status keeps the counts above the contrast floor at
  // the size they are set, while still reading as their own status.
  const tabs = $derived<
    { key: StatusFilter; labelKey: MessageKey; ink: string; count: number }[]
  >([
    { key: "all", labelKey: "filter.all", ink: "var(--ink)", count: stats.all },
    {
      key: "expired",
      labelKey: "filter.expired",
      ink: "var(--expired-strong)",
      count: stats.expired,
    },
    { key: "soon", labelKey: "filter.soon", ink: "var(--soon-strong)", count: stats.soon },
    { key: "fresh", labelKey: "filter.fresh", ink: "var(--fresh-strong)", count: stats.fresh },
  ]);
</script>

<div class="stats" role="group" aria-label={$t("filter.group")}>
  {#each tabs as tab (tab.key)}
    <button
      type="button"
      class="stat"
      style="--ink-status: {tab.ink}"
      aria-pressed={active === tab.key}
      onclick={() => onSelect(tab.key)}
    >
      <span class="stat__count tnum">{tab.count}</span>
      <span class="stat__label">{$t(tab.labelKey)}</span>
    </button>
  {/each}
</div>

<style>
  .stats {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    background: var(--surface);
    border: 1px solid var(--line);
    border-radius: var(--r-md);
    box-shadow: var(--shadow-foot);
    overflow: hidden;
  }

  .stat {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 6px;
    min-height: 60px;
    padding: var(--s-3) var(--s-4);
    border-left: 1px solid var(--line);
    text-align: left;
    transition: background-color var(--t-fast) var(--ease), box-shadow var(--t-fast) var(--ease);
  }

  .stat:first-child {
    border-left: none;
  }

  .stat:hover {
    background: var(--surface-2);
  }

  .stat:focus-visible {
    outline-offset: -3px;
  }

  /* The selected filter is marked by a bar along its foot in its own hue, on a
     faint tint of that hue. aria-pressed is the single source of the state. */
  .stat[aria-pressed="true"] {
    background: color-mix(in oklab, var(--ink-status) 9%, var(--surface));
    box-shadow: inset 0 -3px 0 var(--ink-status);
  }

  .stat__count {
    font-size: var(--fs-lg);
    font-weight: var(--fw-bold);
    line-height: 1;
    color: var(--ink-status);
  }

  .stat__label {
    font-size: var(--fs-sm);
    font-weight: var(--fw-medium);
    line-height: 1.1;
    color: var(--ink-2);
    max-width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .stat[aria-pressed="true"] .stat__label {
    color: var(--ink);
    font-weight: var(--fw-semibold);
  }

  @media (max-width: 479px) {
    .stat {
      align-items: center;
      padding: 10px var(--s-1);
    }
  }

  /* Forced colours drop box-shadow, so the selected filter keeps a visible
     outline in the system highlight colour. */
  @media (forced-colors: active) {
    .stat[aria-pressed="true"] {
      outline: 2px solid Highlight;
      outline-offset: -4px;
    }
  }
</style>

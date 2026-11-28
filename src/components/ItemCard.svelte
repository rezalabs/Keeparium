<script lang="ts">
  import DateStamp from "./DateStamp.svelte";
  import FreshnessBar from "./FreshnessBar.svelte";
  import CategoryBadge from "./CategoryBadge.svelte";
  import Icon from "./Icon.svelte";
  import { countdownParts, daysUntil, formatDate, isValidISODate, relativeLabel } from "../lib/date";
  import { formatQuantity } from "../lib/units";
  import { locale, t } from "../lib/i18n";
  import type { MessageKey } from "../lib/i18n/en";
  import type { EnrichedItem, StatusKey } from "../lib/types";

  const STATUS_LABEL: Record<StatusKey, MessageKey> = {
    expired: "status.expired",
    soon: "status.soon",
    fresh: "status.fresh",
  };

  let {
    item,
    soonDays,
    onEdit,
  }: {
    item: EnrichedItem;
    soonDays: number;
    onEdit: (item: EnrichedItem) => void;
  } = $props();

  const valid = $derived(isValidISODate(item.expiryDate));
  // Progress is the fraction of the relevant window still ahead. The window is
  // the entry's own shelf life when that is longer than the expiring-soon
  // window, so two entries filed today still read differently when one expires
  // tomorrow and the other in three days.
  const total = $derived(valid ? daysUntil(item.expiryDate, new Date(item.createdAt)) : 0);
  const reference = $derived(Math.max(total, soonDays));
  const progress = $derived(
    !valid || item.days <= 0 ? 0 : Math.min(1, item.days / reference),
  );
  const when = $derived(valid ? relativeLabel(item.expiryDate, $locale, $t) : "");
  const exactDate = $derived(valid ? formatDate(item.expiryDate, $locale) : "—");
  const countdown = $derived(countdownParts(item.expiryDate, $locale));
  const descriptionId = $derived(`entry-status-${item.id ?? item.createdAt}`);
  const hasMeta = $derived(Boolean(item.category) || item.quantity != null || Boolean(item.location));
</script>

<li class="entry-item">
  <article class="entry" data-status={item.status}>
    <button
      type="button"
      class="entry__open"
      onclick={() => onEdit(item)}
      aria-label={$t("entry.edit", { name: item.name })}
      aria-describedby={descriptionId}
    >
      <span class="countdown" aria-hidden="true">
        <span class="countdown__count">{countdown.count}</span>
        {#if countdown.unit}<span class="countdown__unit">{countdown.unit}</span>{/if}
      </span>

      <span class="entry__body">
        <span class="entry__name">{item.name}</span>

        <span class="entry__when">
          <span class="entry__status">{$t(STATUS_LABEL[item.status])}</span>
          <span class="entry__date"><DateStamp text={exactDate} /></span>
        </span>

        {#if hasMeta}
          <span class="entry__meta">
            {#if item.category}
              <CategoryBadge category={item.category} />
            {/if}
            {#if item.quantity != null}
              <span class="entry__qty tnum">{formatQuantity(item.quantity, item.unit, $t)}</span>
            {/if}
            {#if item.location}
              <span class="entry__location">
                <Icon name="map-pin" size={13} stroke={2} />
                <span>{item.location}</span>
              </span>
            {/if}
          </span>
        {/if}

        {#if item.notes}
          <span class="entry__notes">{item.notes}</span>
        {/if}
      </span>
    </button>

    <div class="entry__line">
      <FreshnessBar status={item.status} progress={progress} />
    </div>
  </article>
  <span class="sr-only" id={descriptionId}>{#if when}{when}. {/if}{exactDate}.</span>
</li>

<style>
  .entry-item {
    list-style: none;
  }

  /* The countdown stub runs the full height of the entry, so it is painted by
     the entry's own background rather than by the countdown element. */
  .entry {
    position: relative;
    display: flex;
    flex-direction: column;
    background: linear-gradient(
      to right,
      var(--status-fill) var(--stub-w),
      var(--surface) var(--stub-w)
    );
    border: 1px solid var(--line);
    border-radius: var(--r-md);
    box-shadow: var(--shadow-foot);
    overflow: hidden;
    transition: border-color var(--t-fast) var(--ease);
  }

  /* The dashed divider between the countdown stub and the entry body. */
  .entry::before {
    content: "";
    position: absolute;
    top: 0;
    bottom: 0;
    left: var(--stub-w);
    border-left: 2px dashed var(--line);
    pointer-events: none;
  }

  .entry:hover {
    border-color: var(--line-strong);
  }

  .entry[data-status="expired"] {
    --status: var(--expired);
    --status-strong: var(--expired-strong);
    --status-fill: var(--expired-fill);
    --status-fill-ink: var(--expired-fill-ink);
  }

  .entry[data-status="soon"] {
    --status: var(--soon);
    --status-strong: var(--soon-strong);
    --status-fill: var(--soon-fill);
    --status-fill-ink: var(--soon-fill-ink);
  }

  .entry[data-status="fresh"] {
    --status: var(--fresh);
    --status-strong: var(--fresh-strong);
    --status-fill: var(--fresh-fill);
    --status-fill-ink: var(--fresh-fill-ink);
  }

  .entry__open {
    display: grid;
    grid-template-columns: var(--stub-w) minmax(0, 1fr);
    width: 100%;
    min-width: 0;
    text-align: left;
  }

  /* The focus ring wraps the whole entry instead of the button, whose edges
     are clipped by the entry's rounded corners. The button's own outline is
     removed only where :has() can draw the replacement. */
  @supports selector(:has(*)) {
    .entry__open:focus-visible {
      outline: none;
    }

    .entry:has(.entry__open:focus-visible) {
      outline: 2px solid var(--focus);
      outline-offset: 2px;
    }
  }

  .countdown {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: var(--s-1);
    padding: var(--s-3) var(--s-1) 0;
  }

  .countdown__count {
    font-family: var(--font-count);
    font-size: var(--fs-count);
    font-weight: var(--fw-heavy);
    line-height: 1;
    color: var(--status-fill-ink);
    white-space: nowrap;
  }

  .countdown__unit {
    font-size: var(--fs-xs);
    font-weight: var(--fw-semibold);
    line-height: 1;
    text-align: center;
    color: var(--status-fill-ink);
    overflow-wrap: anywhere;
  }

  .entry__body {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 6px;
    min-width: 0;
    padding: var(--s-3) var(--s-4) var(--s-3) calc(var(--s-4) + 2px);
  }

  .entry__name {
    font-size: var(--fs-md);
    font-stretch: var(--stretch-name);
    font-weight: var(--fw-bold);
    line-height: var(--lh-snug);
    color: var(--ink);
    overflow-wrap: anywhere;
  }

  .entry__when {
    display: flex;
    align-items: baseline;
    column-gap: var(--s-3);
    row-gap: var(--s-1);
    flex-wrap: wrap;
    min-width: 0;
  }

  .entry__status {
    font-size: var(--fs-sm);
    font-weight: var(--fw-semibold);
    line-height: 1.2;
    color: var(--status-strong);
  }

  /* The category store can resolve after the entries, so the row is held at the
     tag's height from the first paint and does not grow when the tag arrives. */
  .entry__meta {
    min-height: 22px;
    display: flex;
    align-items: center;
    column-gap: var(--s-3);
    row-gap: 6px;
    flex-wrap: wrap;
    min-width: 0;
  }

  .entry__qty {
    font-size: var(--fs-sm);
    font-weight: var(--fw-medium);
    line-height: 1.2;
    color: var(--ink-2);
  }

  .entry__location {
    display: inline-flex;
    align-items: center;
    gap: var(--s-1);
    min-width: 0;
    font-size: var(--fs-sm);
    line-height: 1.2;
    color: var(--ink-3);
    overflow-wrap: anywhere;
  }

  .entry__location :global(svg) {
    flex: none;
  }

  .entry__notes {
    font-size: var(--fs-sm);
    color: var(--ink-3);
    line-height: 1.45;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }

  .entry__line {
    padding: 0 var(--s-4) var(--s-3) calc(var(--stub-w) + var(--s-4) + 2px);
  }

  @media (min-width: 640px) {
    /* On a wide entry the exact day travels to the far edge, so the right half
       of the row carries information instead of empty space. */
    .entry__when {
      align-self: stretch;
    }

    .entry__date {
      margin-left: auto;
    }
  }

  @media (max-width: 379px) {
    .entry {
      --stub-w: 4rem;
    }

    .entry__body {
      padding-right: var(--s-3);
      padding-left: calc(var(--s-3) + 2px);
    }

    .entry__line {
      padding-right: var(--s-3);
      padding-left: calc(var(--stub-w) + var(--s-3) + 2px);
    }
  }
</style>

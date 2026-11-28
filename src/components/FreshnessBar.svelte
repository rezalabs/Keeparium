<script lang="ts">
  import { STATUS_META } from "../lib/status";
  import { t } from "../lib/i18n";
  import type { StatusKey } from "../lib/types";

  // The life line: shelf life drawn as a single draining bar on a track tinted
  // with the same status hue, so it reads as a gauge for this entry alone.
  let { status, progress }: { status: StatusKey; progress: number } = $props();

  const meta = $derived(STATUS_META[status]);
  const pct = $derived(Math.round(Math.max(0, Math.min(1, progress)) * 100));
</script>

<div
  class="ruler"
  role="meter"
  aria-valuenow={pct}
  aria-valuemin={0}
  aria-valuemax={100}
  aria-label={$t("entry.shelfLife")}
  style="--c: var({meta.color});"
>
  <div class="ruler__fill" style="transform: scaleX({pct / 100})"></div>
</div>

<style>
  .ruler {
    position: relative;
    height: 4px;
    border-radius: 1px;
    background: color-mix(in oklab, var(--c) 20%, var(--surface));
    overflow: hidden;
  }

  /* Scaled rather than resized, so a change in shelf life animates without
     recalculating layout. */
  .ruler__fill {
    height: 100%;
    background: var(--c);
    transform-origin: left center;
    transition: transform var(--t-base) var(--ease);
  }
</style>

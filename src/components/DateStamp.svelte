<script lang="ts">
  import Icon from "./Icon.svelte";

  // The exact expiry day on the entry, in the visitor's own date convention.
  // The countdown carries the urgency; this carries the precision. The caller
  // formats the text, so the same string also feeds the accessible description
  // of the entry.
  let { text }: { text: string } = $props();
</script>

<span class="date">
  <Icon name="calendar" size={13} stroke={2} />
  <span class="tnum">{text}</span>
</span>

<style>
  .date {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    color: var(--ink-2);
    font-size: var(--fs-sm);
    font-weight: var(--fw-medium);
    line-height: 1.2;
  }

  .date :global(svg) {
    flex: none;
    color: var(--ink-3);
  }
</style>

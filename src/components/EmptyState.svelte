<script lang="ts">
  import type { Snippet } from "svelte";
  import Icon from "./Icon.svelte";
  import type { IconName } from "../lib/icons";

  let {
    icon = "sprout",
    title,
    body,
    action,
  }: {
    icon?: IconName;
    title: string;
    body?: string;
    action?: Snippet;
  } = $props();
</script>

<div class="empty">
  <span class="empty__plate" aria-hidden="true">
    <Icon name={icon} size={26} stroke={1.7} />
  </span>
  <h3>{title}</h3>
  {#if body}<p>{body}</p>{/if}
  {#if action}<div class="empty__action">{@render action()}</div>{/if}
</div>

<style>
  .empty {
    display: flex;
    flex-direction: column;
    align-items: center;
    text-align: center;
    gap: var(--s-3);
    padding: var(--s-8) var(--s-6);
    max-width: 27rem;
    margin: 0 auto;
  }

  /* The dashed outline repeats the dashed divider inside every entry, so the
     empty plate reads as an entry still to be filled in. */
  .empty__plate {
    display: grid;
    place-items: center;
    width: 4.5rem;
    height: 4.5rem;
    border-radius: var(--r-md);
    background: var(--surface);
    border: 2px dashed var(--line-strong);
    color: var(--ink-2);
    margin-bottom: var(--s-1);
  }

  h3 {
    font-size: var(--fs-lg);
    font-stretch: var(--stretch-name);
    font-weight: var(--fw-bold);
  }

  p {
    color: var(--ink-2);
    font-size: var(--fs-body);
    line-height: var(--lh-base);
    margin: 0;
  }

  .empty__action {
    margin-top: var(--s-2);
  }
</style>

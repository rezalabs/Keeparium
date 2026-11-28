<script lang="ts">
  import ModalShell from "./ModalShell.svelte";
  import Icon from "./Icon.svelte";
  import { t } from "../lib/i18n";
  import type { IconName } from "../lib/icons";

  let {
    title,
    message,
    icon,
    confirmLabel,
    cancelLabel,
    danger = false,
    onConfirm,
    onClose,
  }: {
    title: string;
    message: string;
    icon?: IconName;
    confirmLabel: string;
    cancelLabel?: string;
    danger?: boolean;
    onConfirm: () => void;
    onClose: () => void;
  } = $props();

  const cancelText = $derived(cancelLabel ?? $t("form.cancel"));
</script>

<ModalShell {title} variant="dialog" {onClose}>
  <div class="body">
    {#if icon}
      <span class="plate" class:plate--danger={danger} aria-hidden="true">
        <Icon name={icon} size={21} stroke={1.9} />
      </span>
    {/if}
    <p>{message}</p>
  </div>

  {#snippet actions()}
    <button type="button" class="btn btn--ghost" onclick={onClose}>{cancelText}</button>
    <button
      type="button"
      class="btn"
      class:btn--danger={danger}
      class:btn--primary={!danger}
      onclick={onConfirm}
    >
      {confirmLabel}
    </button>
  {/snippet}
</ModalShell>

<style>
  .body {
    display: flex;
    gap: var(--s-4);
    align-items: flex-start;
    padding: var(--s-5) 0;
  }

  /* A neutral plate for an ordinary confirmation; red is kept for the
     destructive one, because colour otherwise means shelf life. */
  .plate {
    display: grid;
    place-items: center;
    width: 2.75rem;
    height: 2.75rem;
    border-radius: var(--r-md);
    background: var(--surface-3);
    color: var(--ink-2);
    flex: none;
  }

  .plate--danger {
    background: var(--expired-bg);
    color: var(--expired-strong);
  }

  p {
    color: var(--ink-2);
    line-height: var(--lh-base);
    padding-top: 10px;
  }
</style>

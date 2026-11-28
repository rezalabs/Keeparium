<script lang="ts">
  import { fly } from "svelte/transition";
  import Icon from "./Icon.svelte";
  import { toasts, dismissToast, type ToastKind } from "../lib/toast";
  import { t } from "../lib/i18n";
  import type { IconName } from "../lib/icons";

  const iconFor: Record<ToastKind, IconName> = {
    info: "info",
    success: "check-circle",
    error: "alert",
  };

  const reduce =
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
</script>

<div class="host" aria-live="polite" aria-atomic="false">
  {#each $toasts as toast (toast.id)}
    <div
      class="toast"
      data-kind={toast.kind}
      in:fly={{ y: 24, duration: reduce ? 0 : 220 }}
      out:fly={{ y: 24, duration: reduce ? 0 : 150 }}
    >
      <span class="toast__icon"><Icon name={iconFor[toast.kind]} size={17} /></span>
      <p class="toast__message">{toast.message}</p>
      {#if toast.action}
        <button
          type="button"
          class="toast__action"
          onclick={() => {
            toast.action!.run();
            dismissToast(toast.id);
          }}
        >
          {toast.action!.label}
        </button>
      {/if}
      <button
        type="button"
        class="toast__close"
        aria-label={$t("toast.dismiss")}
        onclick={() => dismissToast(toast.id)}
      >
        <Icon name="x" size={15} />
      </button>
    </div>
  {/each}
</div>

<style>
  .host {
    position: fixed;
    z-index: var(--z-toast);
    left: 50%;
    transform: translateX(-50%);
    bottom: calc(5.25rem + env(safe-area-inset-bottom, 0px));
    width: min(calc(100vw - 1.75rem), 28rem);
    display: flex;
    flex-direction: column;
    gap: var(--s-2);
    pointer-events: none;
  }

  .toast {
    pointer-events: auto;
    display: flex;
    align-items: center;
    gap: 10px;
    padding: var(--s-2) var(--s-2) var(--s-2) 10px;
    background: var(--surface);
    border: 1px solid var(--line-strong);
    border-radius: var(--r-md);
    box-shadow: var(--shadow-float);
    font-size: var(--fs-ui);
    color: var(--ink);
  }

  /* Information stays neutral; only success and failure borrow the fresh and
     expired hues. */
  .toast__icon {
    display: inline-grid;
    place-items: center;
    width: 2rem;
    height: 2rem;
    border-radius: var(--r-sm);
    background: var(--surface-3);
    color: var(--ink-2);
    flex: none;
  }

  .toast[data-kind="success"] .toast__icon {
    background: var(--fresh-bg);
    color: var(--fresh-strong);
  }

  .toast[data-kind="error"] .toast__icon {
    background: var(--expired-bg);
    color: var(--expired-strong);
  }

  .toast__message {
    flex: 1;
    line-height: 1.4;
  }

  .toast__action {
    height: 32px;
    padding: 0 var(--s-3);
    font-size: var(--fs-sm);
    font-weight: var(--fw-semibold);
    color: var(--ink);
    border: 1px solid var(--line-strong);
    border-radius: var(--r-sm);
    white-space: nowrap;
    background: var(--surface);
  }

  .toast__action:hover {
    background: var(--surface-3);
  }

  .toast__close {
    display: inline-grid;
    place-items: center;
    width: 32px;
    height: 32px;
    border-radius: var(--r-sm);
    color: var(--ink-3);
    flex: none;
  }

  .toast__close:hover {
    background: var(--surface-3);
    color: var(--ink);
  }

  @media (min-width: 640px) {
    .host {
      bottom: calc(var(--s-5) + env(safe-area-inset-bottom, 0px));
    }
  }
</style>

<script lang="ts">
  import type { Snippet } from "svelte";
  import { fade, fly } from "svelte/transition";
  import Icon from "./Icon.svelte";
  import { t } from "../lib/i18n";

  interface Props {
    title: string;
    onClose: () => void;
    variant?: "sheet" | "dialog";
    size?: "narrow" | "wide";
    children: Snippet;
    actions?: Snippet;
    headerAction?: Snippet;
  }

  let {
    title,
    onClose,
    variant = "sheet",
    size = "narrow",
    children,
    actions,
    headerAction,
  }: Props = $props();

  let panel: HTMLDivElement | undefined = $state();
  const reduce =
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const backdropDuration = reduce ? 0 : 160;
  const panelDuration = reduce ? 0 : 240;

  $effect(() => {
    const root = document.documentElement;
    const previousOverflow = root.style.overflow;
    root.style.overflow = "hidden";

    const previouslyFocused = document.activeElement as HTMLElement | null;
    const focusables = () =>
      panel
        ? Array.from(
            panel.querySelectorAll<HTMLElement>(
              'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
            ),
          )
        : [];

    queueMicrotask(() => {
      // A form should open with the caret in its first field; a confirmation
      // keeps focus on the first control, which is the safe one to cancel with.
      const items = focusables();
      const field = items.find((element) => /^(input|textarea|select)$/i.test(element.tagName));
      (field ?? items[0])?.focus();
    });

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        onClose();
        return;
      }
      if (event.key === "Tab") {
        const items = focusables();
        if (items.length === 0) return;
        const first = items[0];
        const last = items[items.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener("keydown", onKey, true);
    return () => {
      document.removeEventListener("keydown", onKey, true);
      root.style.overflow = previousOverflow;
      previouslyFocused?.focus?.();
    };
  });
</script>

<div class="overlay" data-variant={variant} transition:fade={{ duration: backdropDuration }}>
  <!-- The scrim is a real button beside the panel rather than a click handler on
       an ancestor, so no interactive control is ever nested inside another. It is
       kept out of the tab order because Escape and the close button already
       provide the keyboard path. -->
  <button
    type="button"
    class="scrim"
    tabindex="-1"
    aria-label={$t("a11y.close")}
    onclick={onClose}
  ></button>

  <div
    class="panel"
    data-variant={variant}
    data-size={size}
    bind:this={panel}
    role="dialog"
    aria-modal="true"
    aria-label={title}
    transition:fly={{ y: variant === "sheet" ? 48 : -18, duration: panelDuration, opacity: 1 }}
  >
    <div class="head">
      <h2>{title}</h2>
      {#if headerAction}{@render headerAction()}{/if}
      <button
        type="button"
        class="iconbtn close"
        onclick={onClose}
        aria-label={$t("a11y.close")}
      >
        <Icon name="x" size={19} />
      </button>
    </div>
    <div class="body" data-variant={variant}>
      {@render children()}
    </div>
    {#if actions}
      <footer class="foot">
        {@render actions()}
      </footer>
    {/if}
  </div>
</div>

<style>
  .overlay {
    position: fixed;
    inset: 0;
    z-index: var(--z-sheet);
    display: flex;
  }

  .scrim {
    position: absolute;
    inset: 0;
    background: var(--scrim);
    border: none;
    border-radius: 0;
    cursor: default;
  }

  .overlay[data-variant="sheet"] {
    align-items: flex-end;
    justify-content: center;
  }

  .overlay[data-variant="dialog"] {
    align-items: center;
    justify-content: center;
    padding: 1rem;
  }

  .panel {
    position: relative;
    z-index: 1;
    background: var(--surface);
    width: 100%;
    max-width: var(--container-narrow);
    max-height: 92dvh;
    display: flex;
    flex-direction: column;
    box-shadow: var(--shadow-float);
  }

  .panel[data-variant="sheet"] {
    border-radius: var(--r-lg) var(--r-lg) 0 0;
    border: 1px solid var(--line);
    border-bottom: none;
  }

  .panel[data-variant="dialog"] {
    border-radius: var(--r-lg);
    border: 1px solid var(--line);
  }

  .panel[data-size="wide"] {
    max-width: var(--container);
  }

  /* A sheet on a phone, a centred panel once there is desk space for one. */
  @media (min-width: 600px) {
    .overlay[data-variant="sheet"] {
      align-items: center;
      padding: 1rem;
    }

    .panel[data-variant="sheet"] {
      border-radius: var(--r-lg);
      border-bottom: 1px solid var(--line);
      max-height: 88dvh;
    }
  }

  .head {
    display: flex;
    align-items: center;
    gap: var(--s-2);
    padding: var(--s-2) var(--s-2) var(--s-2) var(--s-5);
    border-bottom: 1px solid var(--line);
    flex: none;
  }

  .head h2 {
    flex: 1;
    font-size: var(--fs-md);
    font-stretch: var(--stretch-name);
    font-weight: var(--fw-bold);
  }

  .body {
    padding: 0 var(--s-5);
    overflow-y: auto;
    overscroll-behavior: contain;
    flex: 1 1 auto;
  }

  .foot {
    padding: var(--s-3) var(--s-5) calc(var(--s-3) + env(safe-area-inset-bottom, 0px));
    border-top: 1px solid var(--line);
    background: var(--surface);
    display: flex;
    gap: var(--s-2);
    justify-content: flex-end;
    flex: none;
  }

  /* On a phone the actions share the width; on a wider sheet they size to their
     labels and sit on the right, so the primary never stretches pointlessly. */
  .foot :global(.btn) {
    flex: 1 1 0;
    min-width: 0;
  }

  @media (min-width: 560px) {
    .foot :global(.btn) {
      flex: 0 1 auto;
      min-width: 8rem;
    }
  }

  .close {
    position: relative;
    z-index: 2;
  }
</style>

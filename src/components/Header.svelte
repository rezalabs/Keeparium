<script lang="ts">
  import Icon from "./Icon.svelte";
  import BrandMark from "./BrandMark.svelte";
  import { APP_NAME } from "../lib/constants";
  import { t } from "../lib/i18n";
  import type { ThemePref } from "../lib/types";

  let {
    view,
    onToggleSettings,
    onAdd,
    themePref,
    effective,
    onCycleTheme,
    scrolled = false,
    inert = false,
  }: {
    view: "list" | "settings";
    onToggleSettings: () => void;
    onAdd: () => void;
    themePref: ThemePref;
    effective: "light" | "dark";
    onCycleTheme: () => void;
    scrolled?: boolean;
    inert?: boolean;
  } = $props();

  const themeIcon = $derived(effective === "dark" ? "moon" : "sun");
  const themeName = $derived(
    themePref === "dark"
      ? $t("theme.dark")
      : themePref === "light"
        ? $t("theme.light")
        : $t("theme.auto"),
  );
</script>

<header class="head" class:head--scrolled={scrolled} {inert}>
  <div class="head__inner">
    <div class="brand">
      <BrandMark size={32} />
      <span class="brand__text">
        <span class="brand__name">{APP_NAME}</span>
        <span class="brand__tag">{$t("app.tagline")}</span>
      </span>
    </div>

    <div class="tools">
      {#if view === "list"}
        <button
          type="button"
          class="btn btn--primary btn--sm tools__add"
          onclick={onAdd}
        >
          <Icon name="plus" size={16} stroke={2.5} />
          <span>{$t("action.addEntry")}</span>
        </button>
      {/if}
      <button
        type="button"
        class="iconbtn"
        onclick={onCycleTheme}
        aria-label={`${$t("header.themeLabel", { name: themeName })}. ${$t("header.themeChange")}`}
        title={$t("header.themeLabel", { name: themeName })}
      >
        <Icon name={themeIcon} size={19} />
      </button>
      <button
        type="button"
        class="iconbtn"
        class:iconbtn--active={view === "settings"}
        onclick={onToggleSettings}
        aria-label={view === "settings" ? $t("header.backToLedger") : $t("header.settings")}
        aria-pressed={view === "settings"}
      >
        <Icon name={view === "settings" ? "x" : "sliders"} size={19} />
      </button>
    </div>
  </div>
</header>

<style>
  .head {
    position: sticky;
    top: 0;
    z-index: var(--z-header);
    height: var(--header-h);
    background: var(--canvas);
    border-bottom: 1px solid transparent;
    transition: border-color var(--t-base) var(--ease);
  }

  .head--scrolled {
    border-bottom-color: var(--line);
  }

  /* The header shares the ledger's container and gutter so the wordmark, the
     title, the status control, and the cards all sit on one left axis. */
  .head__inner {
    height: 100%;
    max-width: var(--container);
    margin: 0 auto;
    padding: 0 var(--gutter);
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--s-3);
    box-sizing: border-box;
  }

  .brand {
    display: flex;
    align-items: center;
    gap: 10px;
    min-width: 0;
  }

  .brand__text {
    display: flex;
    flex-direction: column;
    gap: 3px;
    min-width: 0;
  }

  .brand__name {
    font-family: var(--font-ui);
    font-size: 1.125rem;
    font-stretch: var(--stretch-title);
    font-weight: var(--fw-heavy);
    line-height: 1;
    color: var(--ink);
  }

  .brand__tag {
    font-size: var(--fs-xs);
    font-weight: var(--fw-medium);
    line-height: 1;
    color: var(--ink-3);
    white-space: nowrap;
  }

  .tools {
    display: flex;
    align-items: center;
    gap: var(--s-1);
    flex: none;
  }

  .tools__add {
    display: none;
    margin-right: var(--s-2);
  }

  @media (min-width: 640px) {
    .tools__add {
      display: inline-flex;
    }
  }

  @media (max-width: 519px) {
    .brand__tag {
      display: none;
    }
  }
</style>

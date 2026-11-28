<script lang="ts">
  import Icon from "./Icon.svelte";
  import { categoryLabel } from "../lib/categories";
  import { SORT_KEYS, SORT_LABEL_KEYS } from "../lib/constants";
  import { t } from "../lib/i18n";
  import type { Category, SortKey } from "../lib/types";

  let {
    query,
    onQuery,
    categories,
    categoryFilter,
    onCategory,
    sort,
    onSort,
  }: {
    query: string;
    onQuery: (value: string) => void;
    categories: Category[];
    categoryFilter: string;
    onCategory: (value: string) => void;
    sort: SortKey;
    onSort: (value: SortKey) => void;
  } = $props();
</script>

<div class="toolbar">
  <div class="search" data-filled={query.length > 0}>
    <span class="search__glyph"><Icon name="search" size={17} /></span>
    <label class="sr-only" for="keeparium-search">{$t("toolbar.searchLabel")}</label>
    <input
      id="keeparium-search"
      class="search__input"
      type="search"
      inputmode="search"
      enterkeyhint="search"
      autocomplete="off"
      placeholder={$t("toolbar.searchPlaceholder")}
      value={query}
      oninput={(event) => onQuery(event.currentTarget.value)}
    />
    {#if query}
      <button
        type="button"
        class="search__clear"
        onclick={() => onQuery("")}
        aria-label={$t("toolbar.clearSearch")}
      >
        <Icon name="x" size={15} />
      </button>
    {/if}
  </div>

  <label class="toolbar__select">
    <span class="sr-only">{$t("toolbar.category")}</span>
    <select
      class="select"
      value={categoryFilter}
      onchange={(event) => onCategory(event.currentTarget.value)}
    >
      <option value="all">{$t("toolbar.allCategories")}</option>
      {#each categories as category (category.id)}
        <option value={category.id}>{categoryLabel(category, $t)}</option>
      {/each}
    </select>
  </label>

  <label class="toolbar__select">
    <span class="sr-only">{$t("toolbar.sort")}</span>
    <select
      class="select"
      value={sort}
      onchange={(event) => onSort(event.currentTarget.value as SortKey)}
    >
      {#each SORT_KEYS as key (key)}
        <option value={key}>{$t(SORT_LABEL_KEYS[key])}</option>
      {/each}
    </select>
  </label>
</div>

<style>
  .toolbar {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: var(--s-2);
  }

  .search {
    grid-column: 1 / -1;
    display: flex;
    align-items: center;
    gap: var(--s-2);
    height: var(--target);
    padding: 0 6px 0 var(--s-3);
    background: var(--surface-2);
    border: 1px solid var(--line-strong);
    border-radius: var(--r-md);
    transition: border-color var(--t-fast) var(--ease), background-color var(--t-fast) var(--ease);
  }

  /* The search field draws its focus ring on the wrapper, so the glyph and the
     clear button sit inside the ring with the text. */
  .search:focus-within {
    border-color: var(--focus);
    background: var(--surface);
    outline: 2px solid var(--focus);
    outline-offset: 1px;
  }

  .search__input:focus-visible {
    outline: none;
  }

  .search__glyph {
    display: inline-grid;
    place-items: center;
    color: var(--ink-3);
    flex: none;
  }

  .search__input {
    flex: 1;
    min-width: 0;
    height: 100%;
    font-family: var(--font-ui);
    font-size: var(--fs-base);
    color: var(--ink);
    background: transparent;
  }

  .search__input::placeholder {
    color: var(--ink-3);
    opacity: 1;
  }

  .search__input::-webkit-search-cancel-button {
    display: none;
  }

  .search__clear {
    display: inline-grid;
    place-items: center;
    width: 32px;
    height: 32px;
    border-radius: var(--r-sm);
    color: var(--ink-3);
    flex: none;
  }

  .search__clear:hover {
    background: var(--surface-3);
    color: var(--ink);
  }

  .toolbar__select {
    display: block;
    min-width: 0;
  }

  .toolbar__select .select {
    height: var(--target);
    font-size: var(--fs-ui);
    font-weight: var(--fw-medium);
    padding-left: 10px;
    padding-right: 2rem;
    background-position: right 10px center;
  }

  @media (min-width: 640px) {
    .toolbar {
      grid-template-columns: minmax(0, 1fr) 10.5rem 10.5rem;
      align-items: center;
    }

    .search {
      grid-column: auto;
    }
  }
</style>

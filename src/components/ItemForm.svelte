<script lang="ts">
  import { untrack } from "svelte";
  import ModalShell from "./ModalShell.svelte";
  import Icon from "./Icon.svelte";
  import { DATE_PRESETS } from "../lib/constants";
  import { addDaysFromToday, formatDate, isValidISODate, toISODate } from "../lib/date";
  import { DEFAULT_UNIT, UNIT_KEYS, unitLabel, type UnitKey } from "../lib/units";
  import { categoryLabel } from "../lib/categories";
  import { locale, t } from "../lib/i18n";
  import type { Category, Item } from "../lib/types";

  let {
    item,
    categories,
    onSave,
    onClose,
    onDelete,
    onShare,
  }: {
    item: Item | null;
    categories: Category[];
    onSave: (item: Item) => void;
    onClose: () => void;
    onDelete?: (item: Item) => void;
    onShare?: (item: Item) => void;
  } = $props();

  const editing = $derived(item != null);
  const title = $derived(editing ? $t("form.editTitle") : $t("form.addTitle"));

  // The sheet is created fresh for each open, so the form deliberately takes a
  // one-off snapshot of the entry instead of tracking later prop changes.
  let name = $state(untrack(() => item?.name ?? ""));
  let expiryDate = $state(untrack(() => item?.expiryDate ?? addDaysFromToday(7)));
  let categoryId = $state<number>(untrack(() => item?.categoryId ?? categories[0]?.id ?? 0));
  // Svelte coerces a number input's binding to number | undefined, never a string.
  let quantity = $state<number | undefined>(untrack(() => item?.quantity));
  let unit = $state<UnitKey>(untrack(() => item?.unit ?? DEFAULT_UNIT));
  let location = $state(untrack(() => item?.location ?? ""));
  let notes = $state(untrack(() => item?.notes ?? ""));

  let nameTouched = $state(false);
  let dateTouched = $state(false);

  const nameEmpty = $derived(name.trim().length === 0);
  const dateInvalid = $derived(!isValidISODate(expiryDate));
  const showNameError = $derived(nameTouched && nameEmpty);
  const showDateError = $derived(dateTouched && dateInvalid);
  const valid = $derived(!nameEmpty && !dateInvalid && categoryId !== 0);

  const filedOn = $derived(item ? formatDate(toISODate(new Date(item.createdAt)), $locale) : "");

  // Highlight the preset that matches the chosen day, so the chip row reads as a
  // chosen option rather than as a set of unrelated actions.
  const activePreset = $derived(
    DATE_PRESETS.find((preset) => addDaysFromToday(preset.days) === expiryDate)?.key ?? null,
  );

  // Categories may not be loaded yet at mount on a fresh profile; once they are,
  // default the selection to the first one instead of leaving it unchosen.
  $effect(() => {
    if ((!categoryId || categoryId === 0) && categories.length > 0) {
      categoryId = categories[0].id ?? 0;
    }
  });

  function applyPreset(days: number) {
    expiryDate = addDaysFromToday(days);
    dateTouched = true;
  }

  function submit() {
    nameTouched = true;
    dateTouched = true;
    if (!valid) return;

    const hasQuantity = typeof quantity === "number" && Number.isFinite(quantity);

    const record: Item = {
      id: item?.id,
      name: name.trim(),
      expiryDate,
      categoryId: Number(categoryId),
      quantity: hasQuantity ? quantity : undefined,
      unit: hasQuantity ? unit : undefined,
      location: location.trim() || undefined,
      notes: notes.trim() || undefined,
      createdAt: item?.createdAt ?? Date.now(),
      updatedAt: Date.now(),
    };
    onSave(record);
  }
</script>

<ModalShell {title} {onClose} variant="sheet" size="wide">
  {#snippet headerAction()}
    {#if editing && item && onShare}
      <button
        type="button"
        class="iconbtn"
        onclick={() => onShare(item)}
        aria-label={$t("entry.share", { name: item.name })}
      >
        <Icon name="share" size={19} stroke={2} />
      </button>
    {/if}
  {/snippet}

  <form class="form" onsubmit={(event) => { event.preventDefault(); submit(); }}>
    <div class="field form__wide">
      <label class="label" for="keeparium-name">{$t("form.name")}</label>
      <input
        id="keeparium-name"
        class="input"
        class:input--invalid={showNameError}
        type="text"
        autocomplete="off"
        placeholder={$t("form.namePlaceholder")}
        bind:value={name}
        onblur={() => (nameTouched = true)}
        aria-invalid={showNameError}
        aria-describedby={showNameError ? "keeparium-name-error" : undefined}
      />
      {#if showNameError}
        <p id="keeparium-name-error" class="error">{$t("form.nameError")}</p>
      {/if}
    </div>

    <div class="field form__wide">
      <label class="label" for="keeparium-expiry">{$t("form.expiry")}</label>
      <input
        id="keeparium-expiry"
        class="input"
        class:input--invalid={showDateError}
        type="date"
        bind:value={expiryDate}
        onblur={() => (dateTouched = true)}
        aria-invalid={showDateError}
        aria-describedby={showDateError ? "keeparium-expiry-error" : undefined}
      />
      {#if showDateError}
        <p id="keeparium-expiry-error" class="error">{$t("form.expiryError")}</p>
      {/if}
      <div class="presets" role="group" aria-label={$t("form.presets")}>
        {#each DATE_PRESETS as preset (preset.key)}
          <button
            type="button"
            class="preset"
            class:preset--active={activePreset === preset.key}
            aria-pressed={activePreset === preset.key}
            onclick={() => applyPreset(preset.days)}
          >
            {$t(preset.key)}
          </button>
        {/each}
      </div>
    </div>

    <div class="row form__wide">
      <div class="field">
        <label class="label" for="keeparium-quantity">
          {$t("form.quantity")}
          <span class="label__hint">({$t("form.optional")})</span>
        </label>
        <input
          id="keeparium-quantity"
          class="input"
          type="number"
          inputmode="decimal"
          min="0"
          step="any"
          bind:value={quantity}
        />
      </div>
      <div class="field">
        <label class="label" for="keeparium-unit">{$t("form.unit")}</label>
        <select id="keeparium-unit" class="select" bind:value={unit}>
          {#each UNIT_KEYS as key (key)}
            <option value={key}>{unitLabel(key, $t)}</option>
          {/each}
        </select>
      </div>
    </div>

    <div class="field">
      <label class="label" for="keeparium-category">{$t("form.category")}</label>
      <select id="keeparium-category" class="select" bind:value={categoryId}>
        {#each categories as category (category.id)}
          <option value={category.id}>{categoryLabel(category, $t)}</option>
        {/each}
      </select>
    </div>

    <div class="field">
      <label class="label" for="keeparium-location">
        {$t("form.location")}
        <span class="label__hint">({$t("form.optional")})</span>
      </label>
      <input
        id="keeparium-location"
        class="input"
        type="text"
        autocomplete="off"
        placeholder={$t("form.locationPlaceholder")}
        bind:value={location}
      />
    </div>

    <div class="field form__wide">
      <label class="label" for="keeparium-notes">
        {$t("form.notes")}
        <span class="label__hint">({$t("form.optional")})</span>
      </label>
      <textarea
        id="keeparium-notes"
        class="textarea"
        rows="2"
        placeholder={$t("form.notesPlaceholder")}
        bind:value={notes}
      ></textarea>
    </div>

    {#if editing && item}
      <p class="filed">{$t("form.filed", { date: filedOn })}</p>
    {/if}
  </form>

  {#snippet actions()}
    {#if editing && item && onDelete}
      <span class="delete-slot">
        <button
          type="button"
          class="btn btn--ghost delete"
          onclick={() => onDelete(item)}
          aria-label={$t("form.deleteEntry")}
        >
          <Icon name="trash" size={16} /> {$t("form.delete")}
        </button>
      </span>
    {/if}
    <button type="button" class="btn btn--ghost" onclick={onClose}>{$t("form.cancel")}</button>
    <button type="button" class="btn btn--primary" onclick={submit} disabled={!valid}>
      {editing ? $t("form.save") : $t("form.submit")}
    </button>
  {/snippet}
</ModalShell>

<style>
  .form {
    display: flex;
    flex-direction: column;
    gap: var(--s-4);
    padding: var(--s-4) 0 var(--s-5);
  }

  /* Once the sheet is wide, the short fields pair up instead of each stretching
     across the full panel. */
  @media (min-width: 640px) {
    .form {
      display: grid;
      grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    }

    .form__wide {
      grid-column: 1 / -1;
    }
  }

  .row {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    gap: var(--s-3);
  }

  .input--invalid,
  .input--invalid:focus-visible {
    border-color: var(--expired-strong);
  }

  .input--invalid:focus-visible {
    outline-color: var(--expired-strong);
  }

  .error {
    font-size: var(--fs-sm);
    font-weight: var(--fw-medium);
    color: var(--expired-strong);
  }

  .presets {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin-top: var(--s-1);
  }

  /* Outlined chips rather than filled ones, so the presets read as a shortcut
     row and never compete with the date field above them. */
  .preset {
    height: 32px;
    padding: 0 var(--s-3);
    border-radius: var(--r-sm);
    border: 1px solid var(--line);
    background: var(--surface);
    color: var(--ink-2);
    font-size: var(--fs-sm);
    font-weight: var(--fw-medium);
    font-variant-numeric: tabular-nums;
    transition: background-color var(--t-fast) var(--ease), color var(--t-fast) var(--ease),
      border-color var(--t-fast) var(--ease);
  }

  .preset:hover {
    background: var(--surface-3);
    border-color: var(--line-strong);
    color: var(--ink);
  }

  .preset--active,
  .preset--active:hover {
    background: var(--action);
    border-color: var(--action);
    color: var(--on-action);
  }

  .filed {
    font-size: var(--fs-sm);
    color: var(--ink-3);
  }

  .delete-slot {
    display: flex;
    margin-right: auto;
  }

  .delete {
    color: var(--expired-strong);
  }

  .delete:hover {
    background: var(--expired-bg);
    color: var(--expired-strong);
  }
  @media (max-width: 380px) {
    .row {
      grid-template-columns: minmax(0, 1fr);
    }
  }
</style>

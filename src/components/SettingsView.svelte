<script lang="ts">
  import Icon from "./Icon.svelte";
  import BrandMark from "./BrandMark.svelte";
  import ConfirmDialog from "./ConfirmDialog.svelte";
  import { APP_NAME, APP_VERSION, SOON_RANGE } from "../lib/constants";
  import {
    BackupFormatError,
    clearAllData,
    exportBackup,
    importBackup,
    saveSettings,
  } from "../lib/db";
  import { categories, items } from "../lib/stores";
  import { toast } from "../lib/toast";
  import { applyTheme } from "../lib/theme";
  import {
    notificationsSupported,
    notifyUrgentDigest,
    requestNotificationPermission,
  } from "../lib/notifications";
  import { daysUntil } from "../lib/date";
  import { getStatus } from "../lib/status";
  import {
    LOCALES,
    LOCALE_NAMES,
    locale,
    setLocale,
    t,
    type Locale,
  } from "../lib/i18n";
  import type { MessageKey } from "../lib/i18n/en";
  import type { IconName } from "../lib/icons";
  import type { Settings, ThemePref } from "../lib/types";

  let { settings }: { settings: Settings } = $props();

  const themeOptions: { value: ThemePref; labelKey: MessageKey; icon: IconName }[] = [
    { value: "auto", labelKey: "theme.auto", icon: "sliders" },
    { value: "light", labelKey: "theme.light", icon: "sun" },
    { value: "dark", labelKey: "theme.dark", icon: "moon" },
  ];

  const supportsNotifications = notificationsSupported();

  let confirmClear = $state(false);
  let fileInput = $state<HTMLInputElement | null>(null);

  const entryCount = $derived($items.length);
  const categoryCount = $derived($categories.length);

  function isLocale(value: string): value is Locale {
    return (LOCALES as readonly string[]).includes(value);
  }

  async function persist(patch: Partial<Settings>): Promise<void> {
    try {
      await saveSettings(patch);
    } catch {
      toast.error($t("toast.saveFailed"));
    }
  }

  async function setTheme(value: ThemePref) {
    applyTheme(value);
    await persist({ theme: value });
  }

  async function setSoon(value: number) {
    await persist({ soonDays: value });
  }

  function onLanguageChange(value: string) {
    if (isLocale(value)) setLocale(value);
  }

  async function toggleNotifications() {
    if (settings.notificationsEnabled) {
      await persist({ notificationsEnabled: false });
      toast.info($t("settings.remindersOff"));
      return;
    }
    if (!notificationsSupported()) {
      toast.error($t("settings.notifyUnsupported"));
      return;
    }
    const permission = await requestNotificationPermission();
    if (permission !== "granted") {
      toast.error($t("settings.notifyBlocked"));
      return;
    }
    await persist({ notificationsEnabled: true });
    toast.success($t("settings.remindersOn"));
    const urgent = $items.filter(
      (entry) => getStatus(daysUntil(entry.expiryDate), settings.soonDays) !== "fresh",
    );
    if (urgent.length) await notifyUrgentDigest(urgent, $t);
  }

  async function doExport() {
    try {
      const data = await exportBackup();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `keeparium-backup-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
      toast.success($t("settings.backupSaved"));
    } catch {
      toast.error($t("settings.backupFailed"));
    }
  }

  function triggerImport() {
    fileInput?.click();
  }

  async function onImportFile(event: Event) {
    const input = event.currentTarget as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;

    try {
      const text = await file.text();
      let parsed: unknown;
      try {
        parsed = JSON.parse(text);
      } catch {
        toast.error($t("settings.backupNotKeeparium"));
        return;
      }
      const result = await importBackup(parsed);
      toast.success(
        $t("settings.importedJoined", {
          items: $t("settings.entries", { n: result.items }),
          categories: $t("settings.categories", { n: result.categories }),
        }),
      );
    } catch (error) {
      toast.error(
        error instanceof BackupFormatError
          ? $t("settings.backupNotKeeparium")
          : $t("settings.backupFailed"),
      );
    } finally {
      input.value = "";
    }
  }

  async function doClear() {
    confirmClear = false;
    try {
      await clearAllData();
      toast.success($t("settings.cleared"));
    } catch {
      toast.error($t("settings.clearFailed"));
    }
  }
</script>

<div class="settings">
  <h1 class="settings__title">{$t("settings.title")}</h1>

  <section class="panel">
    <h2 class="panel__head">{$t("settings.appearance")}</h2>

    <div class="row">
      <div class="row__text">
        <p class="row__title">{$t("settings.theme")}</p>
        <p class="row__desc">{$t("settings.themeDesc")}</p>
      </div>
      <div class="segmented" role="group" aria-label={$t("settings.themeGroup")}>
        {#each themeOptions as option (option.value)}
          <button
            type="button"
            class="segmented__option"
            class:segmented__option--active={settings.theme === option.value}
            aria-pressed={settings.theme === option.value}
            onclick={() => setTheme(option.value)}
          >
            <Icon name={option.icon} size={15} />
            <span>{$t(option.labelKey)}</span>
          </button>
        {/each}
      </div>
    </div>

    <hr class="rule" />

    <div class="row">
      <div class="row__text">
        <p class="row__title">{$t("settings.language")}</p>
        <p class="row__desc">{$t("settings.languageDesc")}</p>
      </div>
      <label class="row__control">
        <span class="sr-only">{$t("settings.language")}</span>
        <select
          class="select"
          value={$locale}
          onchange={(event) => onLanguageChange(event.currentTarget.value)}
        >
          {#each LOCALES as code (code)}
            <option value={code}>{LOCALE_NAMES[code]}</option>
          {/each}
        </select>
      </label>
    </div>
  </section>

  <section class="panel">
    <h2 class="panel__head">{$t("settings.reminders")}</h2>

    <div class="row row--stacked">
      <div class="row__text">
        <p class="row__title">{$t("settings.soonWindow")}</p>
        <p class="row__desc">{$t("settings.soonWindowDesc")}</p>
      </div>
      <div class="segmented segmented--wrap" role="group" aria-label={$t("settings.soonGroup")}>
        {#each SOON_RANGE as option (option.value)}
          <button
            type="button"
            class="segmented__option"
            class:segmented__option--active={settings.soonDays === option.value}
            aria-pressed={settings.soonDays === option.value}
            onclick={() => setSoon(option.value)}
          >
            {$t(option.key)}
          </button>
        {/each}
      </div>
    </div>

    <hr class="rule" />

    <div class="row">
      <div class="row__text">
        <p class="row__title">{$t("settings.notifications")}</p>
        <p class="row__desc">
          {#if supportsNotifications}
            {$t("settings.notificationsDesc")}
          {:else}
            {$t("settings.notificationsUnsupported")}
          {/if}
        </p>
      </div>
      <button
        type="button"
        role="switch"
        class="switch"
        aria-checked={settings.notificationsEnabled}
        aria-label={$t("settings.toggleReminders")}
        disabled={!supportsNotifications}
        onclick={toggleNotifications}
      >
        <span class="switch__knob"></span>
      </button>
    </div>
  </section>

  <section class="panel">
    <h2 class="panel__head">{$t("settings.data")}</h2>

    <div class="counts">
      <span class="count">
        <span class="count__value tnum">{entryCount}</span>
        <span class="count__label">{$t("settings.entries", { n: entryCount })}</span>
      </span>
      <span class="count">
        <span class="count__value tnum">{categoryCount}</span>
        <span class="count__label">{$t("settings.categories", { n: categoryCount })}</span>
      </span>
    </div>

    <p class="row__desc">{$t("settings.staysLocal")}</p>

    <div class="stack">
      <button type="button" class="btn btn--block action" onclick={doExport}>
        <Icon name="download" size={17} /> {$t("settings.export")}
      </button>
      <button type="button" class="btn btn--block action" onclick={triggerImport}>
        <Icon name="upload" size={17} /> {$t("settings.import")}
      </button>
      <button
        type="button"
        class="btn btn--block action action--danger"
        onclick={() => (confirmClear = true)}
      >
        <Icon name="trash" size={17} /> {$t("settings.clear")}
      </button>
    </div>

    <input
      bind:this={fileInput}
      type="file"
      accept="application/json,.json"
      class="hidden-input"
      onchange={onImportFile}
    />
  </section>

  <section class="panel">
    <div class="about">
      <BrandMark size={34} />
      <span class="about__text">
        <span class="about__name">{APP_NAME}</span>
        <span class="about__version">{$t("settings.version", { version: APP_VERSION })}</span>
      </span>
    </div>
    <ul class="about__list">
      <li><Icon name="check-circle" size={16} stroke={1.9} /> {$t("settings.fact1")}</li>
      <li><Icon name="check-circle" size={16} stroke={1.9} /> {$t("settings.fact2")}</li>
      <li><Icon name="check-circle" size={16} stroke={1.9} /> {$t("settings.fact3")}</li>
    </ul>
  </section>
</div>

{#if confirmClear}
  <ConfirmDialog
    title={$t("confirm.clearTitle")}
    message={$t("confirm.clearMessage")}
    icon="trash"
    danger
    confirmLabel={$t("confirm.clearConfirm")}
    onConfirm={doClear}
    onClose={() => (confirmClear = false)}
  />
{/if}

<style>
  .settings {
    max-width: var(--container-narrow);
    margin: 0 auto;
    padding: var(--s-7) 0 var(--s-6);
    display: flex;
    flex-direction: column;
    gap: var(--s-4);
  }

  .settings__title {
    font-size: clamp(var(--fs-xl), 5vw, var(--fs-2xl));
    font-stretch: var(--stretch-title);
    font-weight: var(--fw-heavy);
    letter-spacing: var(--tracking-title);
  }

  .panel {
    padding: var(--s-4) var(--s-5) var(--s-5);
    display: flex;
    flex-direction: column;
    gap: var(--s-4);
    background: var(--surface);
    border: 1px solid var(--line);
    border-radius: var(--r-md);
    box-shadow: var(--shadow-foot);
  }

  .panel__head {
    font-size: var(--fs-md);
    font-stretch: var(--stretch-name);
    font-weight: var(--fw-bold);
    color: var(--ink);
  }

  .row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--s-4);
  }

  .row--stacked {
    align-items: stretch;
    flex-direction: column;
    gap: var(--s-3);
  }

  .row__text {
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
  }

  .row__title {
    font-size: var(--fs-body);
    font-weight: var(--fw-semibold);
    color: var(--ink);
  }

  .row__desc {
    font-size: var(--fs-ui);
    color: var(--ink-3);
    line-height: 1.5;
    max-width: 30rem;
  }

  .row__control {
    flex: none;
    min-width: 10rem;
  }

  /* The track carries a --line-strong edge in both states, so the control
     stays bounded at 3:1 whether it is on or off. */
  .switch {
    position: relative;
    width: 48px;
    height: 30px;
    border-radius: var(--r-round);
    background: var(--surface-2);
    border: 1px solid var(--line-strong);
    flex: none;
    transition: background-color var(--t-base) var(--ease), border-color var(--t-base) var(--ease);
  }

  .switch[aria-checked="true"] {
    background: var(--action);
    border-color: var(--action);
  }

  .switch:disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }

  .switch__knob {
    position: absolute;
    top: 3px;
    left: 3px;
    width: 22px;
    height: 22px;
    border-radius: 50%;
    background: var(--ink-3);
    transition: transform var(--t-base) var(--ease), background-color var(--t-base) var(--ease);
  }

  .switch[aria-checked="true"] .switch__knob {
    background: var(--on-action);
    transform: translateX(18px);
  }

  .counts {
    display: flex;
    gap: var(--s-7);
  }

  .count {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  .count__value {
    font-size: var(--fs-lg);
    font-weight: var(--fw-bold);
    line-height: 1;
    color: var(--ink);
  }

  .count__label {
    font-size: var(--fs-sm);
    color: var(--ink-3);
  }

  .stack {
    display: flex;
    flex-direction: column;
    gap: var(--s-2);
  }

  .action {
    justify-content: flex-start;
  }

  .action--danger {
    margin-top: var(--s-3);
    color: var(--expired-strong);
  }

  .action--danger:hover {
    background: var(--expired-bg);
    border-color: var(--expired-strong);
    color: var(--expired-strong);
  }

  .hidden-input {
    display: none;
  }

  .about {
    display: flex;
    align-items: center;
    gap: var(--s-3);
  }

  .about__text {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  .about__name {
    font-size: var(--fs-md);
    font-stretch: var(--stretch-title);
    font-weight: var(--fw-heavy);
    line-height: var(--lh-tight);
    color: var(--ink);
  }

  .about__version {
    font-size: var(--fs-ui);
    color: var(--ink-3);
  }

  .about__list {
    list-style: none;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: var(--s-2);
  }

  .about__list li {
    display: flex;
    align-items: center;
    gap: var(--s-2);
    font-size: var(--fs-ui);
    color: var(--ink-2);
  }

  /* Neutral ticks: green is reserved for fresh entries. */
  .about__list :global(svg) {
    color: var(--ink-3);
    flex: none;
  }

  @media (max-width: 460px) {
    .row {
      flex-direction: column;
      align-items: stretch;
    }

    .row__control {
      min-width: 0;
    }

    .row:has(.switch) {
      flex-direction: row;
      align-items: center;
    }
  }
</style>

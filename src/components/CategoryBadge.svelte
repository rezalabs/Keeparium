<script lang="ts">
  import Icon from "./Icon.svelte";
  import { categoryLabel } from "../lib/categories";
  import { t } from "../lib/i18n";
  import type { IconName } from "../lib/icons";
  import type { Category } from "../lib/types";

  let { category }: { category: Category } = $props();
</script>

<span class="tag" style="--cat: {category.color}">
  <span class="tag__glyph">
    <Icon name={category.icon as IconName} size={13} stroke={2.4} />
  </span>
  <span>{categoryLabel(category, $t)}</span>
</span>

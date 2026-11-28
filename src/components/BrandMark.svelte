<script lang="ts">
  // Brand mark: a countdown gauge. Keeparium exists to answer one question,
  // how much time is left, so the mark is that answer rendered as a dial: a
  // track, an arc showing the portion remaining, and a generous round cap.
  let { size = 30 }: { size?: number } = $props();
</script>

<svg
  width={size}
  height={size}
  viewBox="0 0 32 32"
  fill="none"
  xmlns="http://www.w3.org/2000/svg"
  aria-hidden="true"
  class="brandmark"
>
  <rect width="32" height="32" rx="9" fill="var(--mark-tile)" />
  <rect
    x="0.5"
    y="0.5"
    width="31"
    height="31"
    rx="8.5"
    fill="none"
    stroke="var(--mark-edge)"
    stroke-width="1"
  />
  <circle cx="16" cy="16" r="8.4" stroke="var(--mark-track)" stroke-width="3" fill="none" />
  <circle
    cx="16"
    cy="16"
    r="8.4"
    stroke="var(--mark-arc)"
    stroke-width="3"
    fill="none"
    stroke-linecap="round"
    stroke-dasharray="35.89 52.78"
    transform="rotate(-90 16 16)"
  />
</svg>

<style>
  .brandmark {
    display: block;
    flex: none;
  }
</style>

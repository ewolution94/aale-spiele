<script lang="ts">
  import { onMount } from 'svelte';
  import Settings from './Settings.svelte';

  let scrolled = $state(false);
  let settings = $state(false);
  onMount(() => {
    const check = () => (scrolled = scrollY > 8);
    check();
    addEventListener('scroll', check, { passive: true });
    return () => removeEventListener('scroll', check);
  });

  function top(event: MouseEvent) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
    event.preventDefault();
    scrollTo({ top: 0, behavior: 'smooth' });
  }
</script>

<header class="bar" class:scrolled>
  <a class="mark" href="/" onclick={top} aria-label="Aale Spiele">
    <img src="/icon.svg" alt="" width="28" height="28" />
    <span class="word"><span class="aale">Aale</span> Spiele</span>
  </a>
  <!-- A real <button> inside (Folio's element): Enter and Space click it, the click reaches here. -->
  <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
  <ewo-settings-button onclick={() => (settings = true)}></ewo-settings-button>
</header>

<Settings bind:open={settings} />

<style>
  .bar {
    position: sticky;
    top: 0;
    z-index: 20;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    height: var(--bar-h);
    /* On a wide monitor its content lines up with the page's column, not with the screen's edges. */
    padding: 0 max(var(--gutter), (100% - var(--page)) / 2 + var(--gutter));
    background: color-mix(in oklab, var(--ewo-bg) 92%, transparent);
    border-bottom: 1px solid transparent;
  }
  .bar.scrolled {
    border-bottom-color: var(--ewo-line-2);
  }

  .mark {
    display: flex;
    align-items: center;
    gap: 10px;
    text-decoration: none;
    white-space: nowrap;
  }
  img {
    display: block;
    border-radius: 8px;
  }
  .word {
    font: 600 17px/1 var(--ewo-sans);
    letter-spacing: -0.01em;
  }
  .aale {
    font: italic 500 21px/1 var(--ewo-serif);
    /* Fraunces ships upright only (as on the landing); its italic is the browser's slant. */
    font-synthesis: style;
  }
  /* The eel wriggles once when you point at it. */
  @media (hover: hover) {
    .mark:hover img {
      animation: wriggle 0.6s var(--ewo-ease);
    }
  }
  @keyframes wriggle {
    25% {
      transform: rotate(-9deg);
    }
    55% {
      transform: rotate(7deg);
    }
    80% {
      transform: rotate(-3deg);
    }
  }
</style>

<script setup lang="ts">
import {
    AdjustmentsHorizontalIcon,
    XMarkIcon,
} from '@heroicons/vue/24/outline';
import { computed, ref } from 'vue';
import { axes, axisLabels, optionLabels } from './useTweaks';
import type { Axis, Tweaks } from './useTweaks';

const props = defineProps<{ state: Tweaks }>();
const emit = defineEmits<{
    (e: 'set', key: Axis, value: string): void;
}>();

// Starts tucked away so it never covers the design on first look.
const open = ref(false);

// Original renders the production page, so only version and theme apply.
const shown = computed<Axis[]>(() =>
    props.state.v === 'original'
        ? ['v', 'theme']
        : (Object.keys(axes) as Axis[]).filter(
              // The stats layout and guide toggle only exist in Direction A.
              (k) => (k !== 'stats' && k !== 'guide') || props.state.v === 'a',
          ),
);

const copied = ref(false);
const copyLink = async () => {
    await navigator.clipboard.writeText(window.location.href);
    copied.value = true;
    window.setTimeout(() => (copied.value = false), 1600);
};
</script>

<template>
    <div class="mk-tweaks" :data-open="open">
        <button
            v-if="!open"
            type="button"
            class="mk-tweaks-fab"
            aria-label="Open tweaks"
            @click="open = true"
        >
            <AdjustmentsHorizontalIcon class="size-5" aria-hidden="true" />
            <span>Tweaks</span>
        </button>

        <section v-else class="mk-tweaks-panel" aria-label="Design tweaks">
            <header class="mk-tweaks-head">
                <h2>Tweaks</h2>
                <button type="button" class="mk-tweaks-link" @click="copyLink">
                    {{ copied ? 'Link copied' : 'Copy link' }}
                </button>
                <button
                    type="button"
                    class="mk-tweaks-close"
                    aria-label="Close tweaks"
                    @click="open = false"
                >
                    <XMarkIcon class="size-4" aria-hidden="true" />
                </button>
            </header>

            <div class="mk-tweaks-body">
                <fieldset v-for="key in shown" :key="key" class="mk-tweaks-row">
                    <legend>{{ axisLabels[key] }}</legend>
                    <div class="mk-tweaks-opts">
                        <button
                            v-for="opt in axes[key]"
                            :key="opt"
                            type="button"
                            :aria-pressed="state[key] === opt"
                            @click="emit('set', key, opt)"
                        >
                            {{ optionLabels[opt] }}
                        </button>
                    </div>
                </fieldset>
            </div>
        </section>
    </div>
</template>

<style scoped>
.mk-tweaks {
    position: fixed;
    right: 1rem;
    bottom: 1rem;
    left: 1rem;
    z-index: 80;
    display: flex;
    justify-content: flex-start;
    pointer-events: none;
    font-family: var(--font-sans);
    color: var(--mk-panel-ink);
}

.mk-tweaks-fab,
.mk-tweaks-panel {
    pointer-events: auto;
}

.mk-tweaks-fab {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    height: 2.75rem;
    padding: 0 1rem;
    border: 1px solid var(--mk-panel-line);
    border-radius: 999px;
    background: var(--mk-panel-bg);
    color: var(--mk-panel-ink);
    font-size: 0.875rem;
    font-weight: 600;
    backdrop-filter: blur(12px);
    box-shadow: 0 8px 24px -12px var(--mk-shadow);
}

.mk-tweaks-panel {
    width: 100%;
    max-width: 21rem;
    max-height: min(36rem, calc(100dvh - 2rem));
    display: flex;
    flex-direction: column;
    border: 1px solid var(--mk-panel-line);
    border-radius: 0.875rem;
    background: var(--mk-panel-bg);
    backdrop-filter: blur(14px);
    box-shadow: 0 18px 40px -20px var(--mk-shadow);
}

.mk-tweaks-head {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    padding: 0.625rem 0.625rem 0.625rem 1rem;
    border-bottom: 1px solid var(--mk-panel-line);
}

.mk-tweaks-head h2 {
    flex: 1;
    font-size: 0.875rem;
    font-weight: 650;
}

.mk-tweaks-link,
.mk-tweaks-close {
    display: flex;
    align-items: center;
    justify-content: center;
    height: 2rem;
    padding: 0 0.625rem;
    border-radius: 0.5rem;
    color: var(--mk-panel-ink-2);
    font-size: 0.8125rem;
    transition: background-color var(--mk-dur-micro) var(--mk-ease-out);
}

.mk-tweaks-close {
    width: 2rem;
    padding: 0;
}

.mk-tweaks-link:hover,
.mk-tweaks-close:hover {
    background: var(--mk-panel-line);
    color: var(--mk-panel-ink);
}

.mk-tweaks-body {
    overflow-y: auto;
    padding: 0.875rem 1rem 1rem;
}

.mk-tweaks-row + .mk-tweaks-row {
    margin-top: 0.875rem;
}

.mk-tweaks-row legend {
    padding-bottom: 0.375rem;
    color: var(--mk-panel-ink-2);
    font-size: 0.75rem;
}

.mk-tweaks-opts {
    display: flex;
    flex-wrap: wrap;
    gap: 0.25rem;
}

.mk-tweaks-opts button {
    height: 2rem;
    padding: 0 0.625rem;
    border: 1px solid var(--mk-panel-line);
    border-radius: 0.5rem;
    font-size: 0.8125rem;
    white-space: nowrap;
    transition:
        background-color var(--mk-dur-micro) var(--mk-ease-out),
        color var(--mk-dur-micro) var(--mk-ease-out);
}

.mk-tweaks-opts button:hover {
    background: var(--mk-panel-line);
}

.mk-tweaks-opts button:active {
    transform: translateY(1px);
}

.mk-tweaks-opts button[aria-pressed='true'] {
    border-color: var(--mk-panel-on);
    background: var(--mk-panel-on);
    color: var(--mk-panel-on-ink);
}

.mk-tweaks button:focus-visible {
    outline: 2px solid var(--mk-signal);
    outline-offset: 2px;
}
</style>

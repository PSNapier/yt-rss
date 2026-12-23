<script setup lang="ts">
import { onUnmounted, ref, watch } from 'vue';

/**
 * A real figure that counts from its previous value when it changes.
 * Duration follows the motion tweak through --mk-dur-long.
 */
const props = defineProps<{ value: number; suffix?: string }>();

const shown = ref(props.value);
let frame = 0;

const durationMs = (): number => {
    const el = document.querySelector('.mk');
    const raw = el
        ? getComputedStyle(el).getPropertyValue('--mk-dur-long')
        : '';

    return Number.parseFloat(raw) || 0;
};

watch(
    () => props.value,
    (to, from) => {
        cancelAnimationFrame(frame);
        const total = durationMs();

        if (total === 0 || from === undefined) {
            shown.value = to;

            return;
        }

        const start = performance.now();
        const step = (now: number) => {
            const t = Math.min(1, (now - start) / total);
            const eased = 1 - Math.pow(1 - t, 3);
            shown.value = Math.round(from + (to - from) * eased);

            if (t < 1) {
                frame = requestAnimationFrame(step);
            }
        };

        frame = requestAnimationFrame(step);
    },
);

onUnmounted(() => cancelAnimationFrame(frame));
</script>

<template>
    <span class="mk-tick" aria-live="polite">
        <span aria-hidden="true">{{ shown }}{{ suffix }}</span>
        <span class="sr-only">{{ value }}{{ suffix }}</span>
    </span>
</template>

<style scoped>
.mk-tick {
    font-variant-numeric: tabular-nums;
}
</style>

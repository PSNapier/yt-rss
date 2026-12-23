<script setup lang="ts">
defineProps<{ count: number }>();

defineEmits<{ clear: []; remove: []; exit: [] }>();
</script>

<template>
    <div class="action-bar" role="region" aria-label="Unsubscribe mode">
        <p aria-live="polite">
            <template v-if="count === 0">
                <span class="max-sm:hidden"
                    >Click a video to select its channel</span
                >
                <span class="sm:hidden">Tap a video</span>
            </template>
            <template v-else>
                <strong>{{ count }}</strong
                >{{ ' ' }}
                <span class="max-sm:hidden">{{
                    count === 1 ? 'channel ' : 'channels '
                }}</span
                >selected
            </template>
        </p>
        <button type="button" :disabled="count === 0" @click="$emit('clear')">
            Clear
        </button>
        <button
            type="button"
            class="action-bar-remove"
            :disabled="count === 0"
            @click="$emit('remove')"
        >
            Unsubscribe
        </button>
        <button type="button" @click="$emit('exit')">Done</button>
    </div>
</template>

<style scoped>
.action-bar {
    position: fixed;
    right: 0;
    bottom: 1.25rem;
    left: 0;
    z-index: 42;
    display: flex;
    align-items: center;
    gap: 0.25rem;
    width: max-content;
    max-width: calc(100% - 1rem);
    margin: 0 auto;
    padding: 0.5rem 0.5rem 0.5rem 1.25rem;
    border: 1px solid var(--border-strong);
    border-radius: 999px;
    background: var(--popover);
    color: var(--popover-foreground);
    box-shadow: 0 12px 28px -14px var(--shadow-tint);
    font-size: 0.875rem;
}

.action-bar p {
    margin-right: 0.5rem;
    white-space: nowrap;
}

.action-bar strong {
    font-weight: 650;
    font-variant-numeric: tabular-nums;
}

.action-bar button {
    height: 2.5rem;
    padding: 0 0.875rem;
    border-radius: 999px;
    font-weight: 600;
    white-space: nowrap;
}

.action-bar button:hover:enabled {
    background: var(--muted);
}

.action-bar button:active:enabled {
    background: var(--border-strong);
}

.action-bar button:focus-visible {
    outline: 2px solid var(--ring);
    outline-offset: 2px;
}

.action-bar .action-bar-remove:enabled {
    background: var(--cherry-solid);
    color: var(--cherry-foreground);
}

.action-bar .action-bar-remove:hover:enabled,
.action-bar .action-bar-remove:active:enabled {
    background: color-mix(in oklch, var(--cherry-solid) 85%, var(--scrim));
}

.action-bar button:disabled {
    color: var(--subtle-foreground);
    cursor: not-allowed;
}

@media (max-width: 22.49rem) {
    .action-bar {
        padding-left: 0.875rem;
        font-size: 0.8125rem;
    }

    .action-bar p {
        margin-right: 0;
    }

    .action-bar button {
        padding: 0 0.5rem;
    }
}

.action-bar-enter-active {
    transition:
        opacity var(--duration-short) var(--ease-enter),
        transform var(--duration-short) var(--ease-enter);
}

.action-bar-leave-active {
    transition:
        opacity var(--duration-micro) var(--ease-exit),
        transform var(--duration-micro) var(--ease-exit);
}

.action-bar-enter-from,
.action-bar-leave-to {
    opacity: 0;
    transform: translateY(1rem);
}

@media (prefers-reduced-motion: reduce) {
    .action-bar-enter-active,
    .action-bar-leave-active {
        transition: none;
    }
}
</style>

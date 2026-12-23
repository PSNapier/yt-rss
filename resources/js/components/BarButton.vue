<script setup lang="ts">
import type { Component } from 'vue';
import {
    Tooltip,
    TooltipContent,
    TooltipTrigger,
} from '@/components/ui/tooltip';

defineProps<{
    icon: Component;
    /** The current state and what a click does. Also the accessible name. */
    tooltip: string;
    /** Omit for a plain action or link. */
    pressed?: boolean;
    /** Marks a mode that leads to removal: pressed shows in cherry. */
    danger?: boolean;
    href?: string;
}>();

defineEmits<{ click: [] }>();
</script>

<template>
    <Tooltip>
        <TooltipTrigger as-child>
            <a
                v-if="href"
                :href="href"
                data-inertia-link="false"
                class="bar-button"
                :aria-label="tooltip"
            >
                <component :is="icon" class="size-5" aria-hidden="true" />
            </a>
            <button
                v-else
                type="button"
                class="bar-button"
                :aria-label="tooltip"
                :aria-pressed="pressed"
                :data-danger="danger || undefined"
                @click="$emit('click')"
            >
                <component :is="icon" class="size-5" aria-hidden="true" />
            </button>
        </TooltipTrigger>
        <TooltipContent
            side="bottom"
            :collision-padding="8"
            class="max-w-64 text-center"
            >{{ tooltip }}</TooltipContent
        >
    </Tooltip>
</template>

<style scoped>
.bar-button {
    position: relative;
    display: flex;
    flex: none;
    align-items: center;
    justify-content: center;
    width: 2.5rem;
    height: 2.5rem;
    border-radius: var(--radius);
    color: var(--muted-foreground);
    transition:
        background-color var(--duration-micro) var(--ease-enter),
        color var(--duration-micro) var(--ease-enter);
}

@media (max-width: 22.49rem) {
    .bar-button {
        width: 2.25rem;
    }
}

/* A 44px tall target inside the 56px bar. */
.bar-button::after {
    position: absolute;
    inset: -0.125rem 0;
    content: '';
}

.bar-button:hover {
    background: var(--muted);
    color: var(--foreground);
}

.bar-button:active {
    background: var(--border-strong);
}

.bar-button:focus-visible {
    outline: 2px solid var(--ring);
    outline-offset: 2px;
}

.bar-button[aria-pressed='true'] {
    background: var(--foreground);
    color: var(--background);
}

.bar-button[data-danger][aria-pressed='true'] {
    background: var(--cherry-solid);
    color: var(--cherry-foreground);
}
</style>

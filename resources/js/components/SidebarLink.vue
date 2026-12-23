<script setup lang="ts">
import type { InertiaLinkProps } from '@inertiajs/vue3';
import { Link } from '@inertiajs/vue3';
import type { Component } from 'vue';
import {
    Tooltip,
    TooltipContent,
    TooltipTrigger,
} from '@/components/ui/tooltip';

defineProps<{
    href: NonNullable<InertiaLinkProps['href']>;
    title: string;
    icon?: Component;
    iconColor?: string;
    active: boolean;
    count?: number;
    /** In the collapsed rail the label is hidden, so a tooltip names the link. */
    collapsed: boolean;
}>();
</script>

<template>
    <Tooltip :disabled="!collapsed">
        <TooltipTrigger as-child>
            <Link
                :href="href"
                class="sidebar-row sidebar-link"
                :aria-current="active ? 'page' : undefined"
            >
                <component
                    :is="icon"
                    class="sidebar-link-icon"
                    :style="{ color: iconColor }"
                    aria-hidden="true"
                />
                <span class="sidebar-label sidebar-link-title">{{
                    title
                }}</span>
                <span v-if="count" class="sidebar-label sidebar-link-count">{{
                    count
                }}</span>
            </Link>
        </TooltipTrigger>
        <TooltipContent side="right" :side-offset="-150">{{
            title
        }}</TooltipContent>
    </Tooltip>
</template>

<style scoped>
.sidebar-link {
    gap: 1.25rem;
    height: 2.75rem;
    padding: 0 0.75rem 0 0.8125rem;
    font-size: 0.875rem;
}

.sidebar-link[aria-current='page'] {
    font-weight: 600;
}

.sidebar-link-icon {
    width: 1.375rem;
    height: 1.375rem;
    flex-shrink: 0;
}

.sidebar-link[aria-current='page'] .sidebar-link-icon {
    color: var(--cherry);
}

.sidebar-link-title {
    min-width: 0;
    flex: 1;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.sidebar-link-count {
    flex: none;
    color: var(--subtle-foreground);
    font-size: 0.75rem;
    font-variant-numeric: tabular-nums;
}
</style>

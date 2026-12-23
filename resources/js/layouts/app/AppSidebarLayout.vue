<script setup lang="ts">
import { usePage } from '@inertiajs/vue3';
import { nextTick, onMounted, onUnmounted, ref } from 'vue';
import AppBar from '@/components/AppBar.vue';
import AppSidebar from '@/components/AppSidebar.vue';
import Breadcrumbs from '@/components/Breadcrumbs.vue';
import {
    SIDEBAR_COOKIE_MAX_AGE,
    SIDEBAR_COOKIE_NAME,
    SIDEBAR_KEYBOARD_SHORTCUT,
} from '@/components/ui/sidebar/utils';
import { Toaster } from '@/components/ui/sonner';
import { TooltipProvider } from '@/components/ui/tooltip';
import { useAppSidebar } from '@/composables/useAppSidebar';
import type { BreadcrumbItem } from '@/types';

type Props = {
    breadcrumbs?: BreadcrumbItem[];
};

withDefaults(defineProps<Props>(), {
    breadcrumbs: () => [],
});

const collapsed = ref(!usePage().props.sidebarOpen);
const main = ref<HTMLElement | null>(null);
const { drawerOpen } = useAppSidebar();
let slide: Animation | null = null;

/**
 * Collapse or expand the sidebar. The page's margin changes at once, then a
 * transform carries the page from where it was drawn to where it now sits,
 * so no layout property animates.
 */
const setCollapsed = async (next: boolean) => {
    const el = main.value;
    const before = el?.getBoundingClientRect().left ?? 0;

    collapsed.value = next;
    document.cookie = `${SIDEBAR_COOKIE_NAME}=${!next}; path=/; max-age=${SIDEBAR_COOKIE_MAX_AGE}`;
    await nextTick();

    if (!el) {
        return;
    }

    // Drop a slide still in flight before measuring, so a quick second press
    // turns around from where the page is.
    slide?.cancel();
    const distance = before - el.getBoundingClientRect().left;
    const styles = getComputedStyle(el);
    const raw = styles.getPropertyValue('--duration-long').trim();
    const duration = parseFloat(raw) * (raw.endsWith('ms') ? 1 : 1000);

    if (!distance || !duration) {
        return;
    }

    slide = el.animate(
        [
            { transform: `translateX(${distance}px)` },
            { transform: 'translateX(0)' },
        ],
        {
            duration,
            easing:
                styles.getPropertyValue('--ease-enter').trim() || 'ease-out',
        },
    );
};

const onKey = (event: KeyboardEvent) => {
    if (
        event.key === SIDEBAR_KEYBOARD_SHORTCUT &&
        (event.metaKey || event.ctrlKey)
    ) {
        event.preventDefault();
        setCollapsed(!collapsed.value);
    }
};

onMounted(() => window.addEventListener('keydown', onKey));
onUnmounted(() => window.removeEventListener('keydown', onKey));
</script>

<template>
    <TooltipProvider :delay-duration="400">
        <div class="app-shell" :data-collapsed="collapsed || undefined">
            <AppSidebar
                :collapsed="collapsed"
                @update:collapsed="setCollapsed"
            />
            <main ref="main" class="app-main" :inert="drawerOpen">
                <!-- Pages without breadcrumbs render their own AppBar. -->
                <AppBar v-if="breadcrumbs.length > 0">
                    <Breadcrumbs :breadcrumbs="breadcrumbs" />
                </AppBar>
                <slot />
            </main>
        </div>
    </TooltipProvider>
    <Toaster />
</template>

<style scoped>
.app-shell {
    --sidebar-full: 15rem;
    --sidebar-mini: 4.5rem;
    min-height: 100dvh;
    overflow-x: clip;
}

.app-main {
    min-width: 0;
}

@media (min-width: 48rem) {
    .app-main {
        margin-left: var(--sidebar-full);
    }

    .app-shell[data-collapsed] .app-main {
        margin-left: var(--sidebar-mini);
    }
}
</style>

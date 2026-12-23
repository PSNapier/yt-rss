<script setup lang="ts">
import { Bars3Icon } from '@heroicons/vue/24/outline';
import { useAppSidebar } from '@/composables/useAppSidebar';

const { drawerOpen } = useAppSidebar();
</script>

<!-- The page's one sticky band: the menu button on phones, then the page's
     own title and controls. Opaque, so nothing shows through it. -->
<template>
    <header
        class="sticky top-0 z-40 flex h-(--bar-height) items-center gap-1 border-b bg-background px-2 md:px-6"
    >
        <button
            type="button"
            class="flex size-11 shrink-0 items-center justify-center rounded-lg hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring active:bg-border-strong md:hidden"
            :aria-expanded="drawerOpen"
            aria-controls="app-sidebar"
            aria-label="Open menu"
            @click="drawerOpen = true"
        >
            <Bars3Icon class="size-6" aria-hidden="true" />
        </button>
        <slot />
    </header>
</template>

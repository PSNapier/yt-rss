<script setup lang="ts">
import {
    ChevronDoubleLeftIcon,
    ChevronDoubleRightIcon,
    Cog6ToothIcon,
    PlusIcon,
    XMarkIcon,
} from '@heroicons/vue/24/outline';
import { Link, usePage } from '@inertiajs/vue3';
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue';
import AppLogoIcon from '@/components/AppLogoIcon.vue';
import SidebarLink from '@/components/SidebarLink.vue';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import UserMenuContent from '@/components/UserMenuContent.vue';
import { useAppSidebar } from '@/composables/useAppSidebar';
import { useCurrentUrl } from '@/composables/useCurrentUrl';
import { useMainNavItems } from '@/composables/useMainNavItems';
import { resolveGroupColor } from '@/lib/groupColors';
import { resolveGroupIcon } from '@/lib/groupIcons';
import { landing } from '@/routes';
import groups from '@/routes/groups';
import subscriptions from '@/routes/subscriptions';

const props = defineProps<{ collapsed: boolean }>();
const emit = defineEmits<{ 'update:collapsed': [value: boolean] }>();

const page = usePage();
const user = computed(() => page.props.auth.user);
const mainLinks = useMainNavItems();
const { isCurrentUrl } = useCurrentUrl();
const { drawerOpen } = useAppSidebar();

const collapseButton = ref<HTMLButtonElement | null>(null);
const expandButton = ref<HTMLButtonElement | null>(null);
const closeButton = ref<HTMLButtonElement | null>(null);

/**
 * Swallow the second half of a double click. The rail moves under the
 * pointer, so that click would land on whatever took the button's place
 * (the home link, or something in the page, whose text it would select).
 */
const DOUBLE_CLICK_MS = 400;

const guardDoubleClick = (first: MouseEvent) => {
    const stop = (event: MouseEvent) => {
        const samePlace =
            Math.abs(event.clientX - first.clientX) < 6 &&
            Math.abs(event.clientY - first.clientY) < 6;

        if (event.detail > 0 && samePlace) {
            event.preventDefault();
            event.stopPropagation();
        }
    };

    window.addEventListener('mousedown', stop, true);
    window.addEventListener('click', stop, true);
    window.setTimeout(() => {
        window.removeEventListener('mousedown', stop, true);
        window.removeEventListener('click', stop, true);
    }, DOUBLE_CLICK_MS);
};

const toggle = async (event: MouseEvent) => {
    const next = !props.collapsed;

    // detail is 0 for a keyboard press, which has no pointer to guard. This
    // click is already past the window, so the guard cannot catch it.
    if (event.detail > 0) {
        guardDoubleClick(event);
    }

    emit('update:collapsed', next);
    await nextTick();

    // The pressed button hides, so focus moves to the one that replaces it.
    (next ? expandButton : collapseButton).value?.focus({
        preventScroll: true,
    });
};

const closeDrawer = () => {
    drawerOpen.value = false;
};

// Any link closes the drawer, including the current page and the plain
// "Manage groups" anchor that may only change the hash.
const onSidebarClick = (event: MouseEvent) => {
    if ((event.target as HTMLElement).closest('a')) {
        closeDrawer();
    }
};

watch(() => page.url, closeDrawer);

// Focus goes into the drawer when it opens and back to the menu button when
// it closes. The page behind is inert meanwhile (see the layout).
let opener: HTMLElement | null = null;

// Before the DOM updates, while the menu button still has focus.
watch(drawerOpen, (open) => {
    if (open) {
        opener = document.activeElement as HTMLElement | null;
    }
});

watch(
    drawerOpen,
    (open) => {
        if (open) {
            closeButton.value?.focus({ preventScroll: true });
        } else {
            opener?.focus({ preventScroll: true });
            opener = null;
        }
    },
    { flush: 'post' },
);

const closeOnDesktop = (event: MediaQueryListEvent) => {
    if (event.matches) {
        closeDrawer();
    }
};

const onKey = (event: KeyboardEvent) => {
    if (event.key === 'Escape') {
        closeDrawer();
    }
};

let desktop: MediaQueryList | null = null;

onMounted(() => {
    desktop = window.matchMedia('(min-width: 48rem)');
    desktop.addEventListener('change', closeOnDesktop);
    window.addEventListener('keydown', onKey);
});

onUnmounted(() => {
    desktop?.removeEventListener('change', closeOnDesktop);
    window.removeEventListener('keydown', onKey);
});
</script>

<template>
    <Transition name="sidebar-scrim">
        <button
            v-if="drawerOpen"
            type="button"
            class="sidebar-scrim md:hidden"
            aria-label="Close menu"
            tabindex="-1"
            @click="closeDrawer"
        />
    </Transition>

    <!-- One element for both sizes: a fixed rail on desktop, a drawer on
         phones. -->
    <aside
        id="app-sidebar"
        class="sidebar"
        :data-open="drawerOpen || undefined"
        :data-collapsed="collapsed || undefined"
        aria-label="Sidebar"
        @click="onSidebarClick"
    >
        <div class="sidebar-top">
            <Link
                :href="landing()"
                class="sidebar-brand"
                :tabindex="collapsed ? -1 : undefined"
            >
                <AppLogoIcon class="sidebar-logo" aria-hidden="true" />
                <span class="sidebar-label sidebar-name">Peristalsis</span>
            </Link>

            <!-- Two still buttons, one per state. Neither travels: each fades
                 where it stands, so the logo is the fixed point. -->
            <button
                ref="collapseButton"
                type="button"
                class="sidebar-icon-button sidebar-collapse"
                aria-label="Collapse sidebar"
                aria-controls="app-sidebar"
                aria-expanded="true"
                title="Collapse sidebar"
                @click="toggle"
            >
                <ChevronDoubleLeftIcon class="size-5" aria-hidden="true" />
            </button>
            <button
                ref="expandButton"
                type="button"
                class="sidebar-icon-button sidebar-expand"
                aria-label="Expand sidebar"
                aria-controls="app-sidebar"
                aria-expanded="false"
                title="Expand sidebar"
                @click="toggle"
            >
                <ChevronDoubleRightIcon class="size-5" aria-hidden="true" />
            </button>

            <button
                ref="closeButton"
                type="button"
                class="sidebar-icon-button sidebar-close"
                aria-label="Close menu"
                @click="closeDrawer"
            >
                <XMarkIcon class="size-6" aria-hidden="true" />
            </button>
        </div>

        <nav aria-label="Main" class="sidebar-list">
            <SidebarLink
                v-for="item in mainLinks"
                :key="item.title"
                :href="item.href"
                :title="item.title"
                :icon="item.icon"
                :active="isCurrentUrl(item.href)"
                :collapsed="collapsed"
            />
        </nav>

        <nav aria-label="Groups" class="sidebar-groups">
            <div class="sidebar-groups-head sidebar-label">
                <h2>Groups</h2>
                <a
                    :href="`${subscriptions.index().url}#group-management`"
                    data-inertia-link="false"
                    class="sidebar-icon-button sidebar-icon-button-small"
                    aria-label="Manage groups"
                    title="Manage groups"
                >
                    <PlusIcon class="size-4" aria-hidden="true" />
                </a>
            </div>
            <div class="sidebar-list">
                <SidebarLink
                    v-for="group in page.props.channelGroups"
                    :key="group.id"
                    :href="groups.show(group.slug)"
                    :title="group.name"
                    :icon="resolveGroupIcon(group.icon, group.name)"
                    :icon-color="resolveGroupColor(group.color)?.icon"
                    :active="isCurrentUrl(groups.show(group.slug))"
                    :count="group.channels_count"
                    :collapsed="collapsed"
                />
            </div>
        </nav>

        <DropdownMenu v-if="user">
            <DropdownMenuTrigger as-child>
                <button
                    type="button"
                    class="sidebar-row sidebar-account"
                    :aria-label="`Account menu for ${user.name}`"
                    data-test="sidebar-menu-button"
                >
                    <span class="sidebar-avatar" aria-hidden="true">{{
                        user.name[0]
                    }}</span>
                    <span class="sidebar-label sidebar-account-text">
                        <span class="sidebar-account-name">{{
                            user.name
                        }}</span>
                        <span class="sidebar-account-hint"
                            >Settings and log out</span
                        >
                    </span>
                    <Cog6ToothIcon
                        class="sidebar-label size-5 flex-none"
                        aria-hidden="true"
                    />
                </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent side="top" align="start" class="min-w-56">
                <UserMenuContent :user="user" />
            </DropdownMenuContent>
        </DropdownMenu>
    </aside>
</template>

<style>
/* Rows are shared with SidebarLink. The hover fill is its own clipped layer,
   so in the rail it narrows to a pill around the icon. */
.sidebar-row {
    position: relative;
    isolation: isolate;
    display: flex;
    flex: none;
    align-items: center;
    color: var(--foreground);
}

.sidebar-row::before {
    position: absolute;
    inset: 0;
    z-index: -1;
    border-radius: var(--radius);
    background: var(--muted);
    clip-path: inset(0 0 0 0 round var(--radius));
    opacity: 0;
    content: '';
    transition:
        opacity var(--duration-micro) var(--ease-enter),
        clip-path var(--duration-long) var(--ease-enter);
}

.sidebar-row:hover::before,
.sidebar-row[aria-current='page']::before,
.sidebar-row[data-state='open']::before {
    opacity: 1;
}

.sidebar :focus-visible {
    outline: 2px solid var(--ring);
    outline-offset: -2px;
    border-radius: var(--radius);
}

@media (min-width: 48rem) {
    .sidebar[data-collapsed] .sidebar-row::before {
        clip-path: inset(0 calc(100% - 3rem) 0 0 round var(--radius));
    }

    .sidebar[data-collapsed] .sidebar-row:focus-visible {
        outline-offset: -2px;
        clip-path: inset(0 calc(100% - 3rem) 0 0);
    }

    /* Labels leave first and return late, so the rail never shows them half
       cut by the clip. */
    .sidebar-label {
        transition:
            opacity var(--duration-short) var(--ease-enter)
                calc(var(--duration-long) * 0.2),
            visibility 0s;
    }

    .sidebar[data-collapsed] .sidebar-label {
        visibility: hidden;
        opacity: 0;
        transition:
            opacity var(--duration-micro) var(--ease-enter),
            visibility 0s linear var(--duration-micro);
    }
}

@media (prefers-reduced-motion: reduce) {
    .sidebar,
    .sidebar *,
    .sidebar *::before {
        transition: none;
    }
}
</style>

<style scoped>
/*
 * Rail geometry. Every icon centre sits 2.25rem from the left edge in both
 * states, so collapsing only clips and fades: no icon moves.
 */
.sidebar {
    position: fixed;
    top: 0;
    bottom: 0;
    left: 0;
    z-index: 50;
    display: flex;
    width: var(--sidebar-full);
    flex-direction: column;
    gap: 0.75rem;
    padding: 0 0.75rem 0.75rem;
    overflow-x: hidden;
    overflow-y: auto;
    background: var(--sidebar);
    scrollbar-width: thin;
    scrollbar-color: var(--border-strong) transparent;
}

.sidebar-top {
    position: relative;
    display: flex;
    flex: none;
    align-items: center;
    gap: 0.25rem;
    height: var(--bar-height);
}

.sidebar-brand {
    display: flex;
    min-width: 0;
    flex: 1;
    align-items: center;
    gap: 0.625rem;
    height: 2.5rem;
    padding: 0 0.625rem;
    font-size: 1.125rem;
    font-weight: 650;
    letter-spacing: -0.02em;
}

.sidebar-logo {
    width: 1.75rem;
    height: 1.75rem;
    flex: none;
    color: var(--cherry);
}

.sidebar-name {
    overflow: hidden;
    white-space: nowrap;
}

.sidebar-icon-button {
    display: flex;
    flex: none;
    align-items: center;
    justify-content: center;
    width: 2.75rem;
    height: 2.75rem;
    border-radius: var(--radius);
}

.sidebar-icon-button-small {
    width: 2rem;
    height: 2rem;
    color: var(--subtle-foreground);
}

.sidebar-icon-button:hover {
    background: var(--muted);
    color: var(--foreground);
}

.sidebar-icon-button:active {
    background: var(--border-strong);
}

.sidebar-collapse,
.sidebar-expand {
    display: none;
}

.sidebar-list {
    display: flex;
    flex-direction: column;
    gap: 0.125rem;
}

.sidebar-groups {
    padding-top: 0.75rem;
    border-top: 1px solid var(--border);
}

.sidebar-groups-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0 0.25rem 0.25rem 0.75rem;
}

.sidebar-groups-head h2 {
    text-wrap: balance;
    font-size: 1rem;
    font-weight: 600;
}

.sidebar-account {
    gap: 0.75rem;
    margin-top: auto;
    padding: 0.5rem 0.5rem 0.5rem 0.375rem;
    color: var(--subtle-foreground);
    text-align: left;
}

.sidebar-avatar {
    display: flex;
    flex: none;
    align-items: center;
    justify-content: center;
    width: 2.25rem;
    height: 2.25rem;
    border-radius: 999px;
    background: var(--cherry-solid);
    color: var(--cherry-foreground);
    font-size: 0.875rem;
    font-weight: 650;
}

.sidebar-account-text {
    display: flex;
    min-width: 0;
    flex: 1;
    flex-direction: column;
    white-space: nowrap;
}

.sidebar-account-name {
    overflow: hidden;
    color: var(--foreground);
    font-size: 0.875rem;
    font-weight: 600;
    text-overflow: ellipsis;
}

.sidebar-account-hint {
    font-size: 0.75rem;
}

@media (min-width: 48rem) {
    .sidebar-close {
        display: none;
    }

    /* The rail is the full sidebar, clipped. The width never animates. */
    .sidebar {
        clip-path: inset(0 0 0 0);
        transition: clip-path var(--duration-long) var(--ease-enter);
    }

    .sidebar[data-collapsed] {
        clip-path: inset(0 calc(var(--sidebar-full) - var(--sidebar-mini)) 0 0);
    }

    .sidebar-brand {
        padding-right: 3rem;
    }

    .sidebar-collapse,
    .sidebar-expand {
        position: absolute;
        top: calc(50% - 1.375rem);
        display: flex;
    }

    /* Collapse: at the open sidebar's right edge. Leaves with the labels and
       returns with them. */
    .sidebar-collapse {
        right: 0;
        color: var(--subtle-foreground);
        transition:
            opacity var(--duration-short) var(--ease-enter)
                calc(var(--duration-long) * 0.2),
            visibility 0s;
    }

    .sidebar[data-collapsed] .sidebar-collapse {
        visibility: hidden;
        opacity: 0;
        transition:
            opacity var(--duration-micro) var(--ease-enter),
            visibility 0s linear var(--duration-micro);
    }

    /* Expand: centred on the logo. Hidden until the pointer or keyboard
       focus reaches it, then the two trade places by opacity alone. */
    .sidebar-expand {
        left: 0.125rem;
        visibility: hidden;
        opacity: 0;
        transition:
            opacity var(--duration-micro) var(--ease-enter),
            visibility 0s linear var(--duration-micro);
    }

    .sidebar[data-collapsed] .sidebar-expand {
        visibility: visible;
        transition: opacity var(--duration-micro) var(--ease-enter);
    }

    .sidebar[data-collapsed] .sidebar-expand:hover,
    .sidebar[data-collapsed] .sidebar-expand:focus-visible {
        opacity: 1;
    }

    .sidebar-logo {
        transition: opacity var(--duration-micro) var(--ease-enter);
    }

    .sidebar[data-collapsed]
        .sidebar-top:has(.sidebar-expand:is(:hover, :focus-visible))
        .sidebar-logo {
        opacity: 0;
    }
}

@media (max-width: 47.99rem) {
    .sidebar {
        width: min(20rem, 85%);
        visibility: hidden;
        box-shadow: 24px 0 48px -24px var(--shadow-tint);
        transform: translateX(-105%);
        transition:
            transform var(--duration-short) var(--ease-exit),
            visibility 0s linear var(--duration-short);
    }

    .sidebar[data-open] {
        visibility: visible;
        transform: none;
        transition: transform var(--duration-long) var(--ease-enter);
    }
}

.sidebar-scrim {
    position: fixed;
    inset: 0;
    z-index: 45;
    background: var(--scrim);
}

.sidebar-scrim-enter-active,
.sidebar-scrim-leave-active {
    transition: opacity var(--duration-short) var(--ease-enter);
}

.sidebar-scrim-enter-from,
.sidebar-scrim-leave-to {
    opacity: 0;
}

@media (prefers-reduced-motion: reduce) {
    .sidebar,
    .sidebar-logo,
    .sidebar-collapse,
    .sidebar-expand,
    .sidebar-scrim {
        transition: none;
    }
}
</style>

<script setup lang="ts">
import { Bars2Icon, PlusIcon, XMarkIcon } from '@heroicons/vue/24/outline';
import { Link } from '@inertiajs/vue3';
import { onMounted, onUnmounted, ref } from 'vue';
import MockLogo from '../MockLogo.vue';
import { useMockNav } from '../useMockNav';
import { edit as profileEdit } from '@/routes/profile';

const { mainLinks, groupLinks, user, homeUrl, manageGroupsUrl } = useMockNav();
const drawerOpen = ref(false);

const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
        drawerOpen.value = false;
    }
};

onMounted(() => window.addEventListener('keydown', onKey));
onUnmounted(() => window.removeEventListener('keydown', onKey));
</script>

<template>
    <div class="b-shell">
        <header class="b-bar">
            <Link :href="homeUrl" class="b-brand">
                <MockLogo class="size-5" />
                <span>peristalsis</span>
            </Link>

            <nav class="b-tabs b-desk" aria-label="Main">
                <Link
                    v-for="link in mainLinks"
                    :key="link.title"
                    :href="link.href"
                    class="b-tab"
                    :aria-current="link.active ? 'page' : undefined"
                >
                    {{ link.title.toLowerCase() }}
                </Link>
            </nav>

            <div class="flex-1" />

            <Link v-if="user" :href="profileEdit().url" class="b-user b-desk">
                <span class="b-user-dot" aria-hidden="true">{{
                    user.name[0]
                }}</span>
                {{ user.name }}
            </Link>

            <button
                type="button"
                class="b-menu b-phone"
                :aria-expanded="drawerOpen"
                aria-controls="b-drawer"
                :aria-label="drawerOpen ? 'Close menu' : 'Open menu'"
                @click="drawerOpen = !drawerOpen"
            >
                <XMarkIcon
                    v-if="drawerOpen"
                    class="size-5"
                    aria-hidden="true"
                />
                <Bars2Icon v-else class="size-5" aria-hidden="true" />
            </button>

            <Transition name="b-drawer">
                <nav
                    v-if="drawerOpen"
                    id="b-drawer"
                    class="b-drawer b-phone"
                    aria-label="Main"
                >
                    <p class="b-drawer-label">routes</p>
                    <Link
                        v-for="link in mainLinks"
                        :key="link.title"
                        :href="link.href"
                        class="b-drawer-row"
                        :aria-current="link.active ? 'page' : undefined"
                    >
                        <component
                            :is="link.icon"
                            class="size-5"
                            aria-hidden="true"
                        />
                        <span class="flex-1">{{ link.title }}</span>
                    </Link>
                    <!-- Feed controls, so they stay one tap away deep in the feed. -->
                    <slot name="drawer" />
                    <p class="b-drawer-label">groups</p>
                    <Link
                        v-for="link in groupLinks"
                        :key="link.href"
                        :href="link.href"
                        class="b-drawer-row"
                    >
                        <component
                            :is="link.icon"
                            class="size-5"
                            aria-hidden="true"
                        />
                        <span class="flex-1 truncate">{{ link.title }}</span>
                        <span class="b-num">{{ link.count }}</span>
                    </Link>
                    <Link
                        v-if="user"
                        :href="profileEdit().url"
                        class="b-drawer-row b-drawer-user"
                    >
                        <span class="b-user-dot" aria-hidden="true">{{
                            user.name[0]
                        }}</span>
                        <span class="flex-1">Settings</span>
                    </Link>
                </nav>
            </Transition>
        </header>

        <Transition name="b-scrim">
            <button
                v-if="drawerOpen"
                type="button"
                class="b-scrim b-phone"
                aria-label="Close menu"
                tabindex="-1"
                @click="drawerOpen = false"
            />
        </Transition>

        <nav class="b-groups" aria-label="Groups">
            <Link
                v-for="link in groupLinks"
                :key="link.href"
                :href="link.href"
                class="b-group"
            >
                <component :is="link.icon" class="size-4" aria-hidden="true" />
                {{ link.title }}
                <span class="b-num">{{ link.count }}</span>
            </Link>
            <a
                :href="manageGroupsUrl"
                class="b-group b-group-add"
                aria-label="Manage groups"
            >
                <PlusIcon class="size-4" aria-hidden="true" />
            </a>
        </nav>

        <main class="b-main">
            <slot />
        </main>
    </div>
</template>

<style scoped>
.b-shell {
    --b-bar: 3rem;
    --b-groups: 2.5rem;
    min-height: 100dvh;
}

.b-shell .b-desk {
    display: none;
}

@media (min-width: 48rem) {
    .b-shell .b-desk {
        display: flex;
    }

    .b-shell .b-phone {
        display: none;
    }
}

.b-bar {
    position: sticky;
    top: 0;
    z-index: 40;
    display: flex;
    align-items: stretch;
    height: var(--b-bar);
    border-bottom: 1px solid var(--mk-line-strong);
    background: var(--mk-bg);
}

.b-brand {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    padding: 0 1rem;
    border-right: 1px solid var(--mk-line);
    font-family: var(--mk-font-mono);
    font-size: 0.875rem;
    font-weight: 600;
}

.b-tabs {
    align-items: stretch;
}

.b-tab {
    position: relative;
    display: flex;
    align-items: center;
    padding: 0 1rem;
    border-right: 1px solid var(--mk-line);
    color: var(--mk-ink-2);
    font-family: var(--mk-font-mono);
    font-size: 0.8125rem;
    transition:
        color var(--mk-dur-micro) var(--mk-ease-out),
        background-color var(--mk-dur-micro) var(--mk-ease-out);
}

.b-tab:hover {
    background: var(--mk-surface);
    color: var(--mk-ink);
}

/* Active route: a cherry baseline, the HUD's "armed" mark. */
.b-tab[aria-current='page'] {
    color: var(--mk-ink);
}

.b-tab[aria-current='page']::after {
    content: '';
    position: absolute;
    right: 0;
    bottom: -1px;
    left: 0;
    height: 2px;
    background: var(--mk-signal);
}

.b-user {
    align-items: center;
    gap: 0.5rem;
    padding: 0 1rem;
    border-left: 1px solid var(--mk-line);
    color: var(--mk-ink-2);
    font-family: var(--mk-font-mono);
    font-size: 0.8125rem;
}

.b-user:hover {
    color: var(--mk-ink);
}

.b-user-dot {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 1.5rem;
    height: 1.5rem;
    border: 1px solid var(--mk-signal);
    color: var(--mk-signal);
    font-size: 0.75rem;
    font-weight: 600;
}

.b-menu {
    display: flex;
    align-items: center;
    justify-content: center;
    width: var(--b-bar);
    border-left: 1px solid var(--mk-line);
}

.b-menu:active {
    background: var(--mk-surface);
}

.b-groups {
    position: sticky;
    top: var(--b-bar);
    z-index: 30;
    display: flex;
    height: var(--b-groups);
    overflow-x: auto;
    border-bottom: 1px solid var(--mk-line);
    background: var(--mk-bg);
    scrollbar-width: none;
}

.b-group {
    display: flex;
    flex: none;
    align-items: center;
    gap: 0.5rem;
    padding: 0 1rem;
    border-right: 1px solid var(--mk-line);
    color: var(--mk-ink-2);
    font-size: 0.8125rem;
    transition:
        color var(--mk-dur-micro) var(--mk-ease-out),
        background-color var(--mk-dur-micro) var(--mk-ease-out);
}

.b-group:hover {
    background: var(--mk-surface);
    color: var(--mk-ink);
}

.b-group-add {
    color: var(--mk-ink-3);
}

.b-num {
    color: var(--mk-ink-3);
    font-family: var(--mk-font-mono);
    font-size: 0.75rem;
    font-variant-numeric: tabular-nums;
}

.b-main {
    min-width: 0;
}

/* Phone drawer: a full-width instrument sheet under the bar. */
.b-drawer {
    position: absolute;
    top: 100%;
    right: 0;
    left: 0;
    max-height: calc(100dvh - var(--b-bar));
    overflow-y: auto;
    border-bottom: 1px solid var(--mk-line-strong);
    background: var(--mk-bg);
}

.b-drawer-label {
    padding: 1rem 1rem 0.375rem;
    color: var(--mk-ink-3);
    font-family: var(--mk-font-mono);
    font-size: 0.75rem;
}

.b-drawer-row {
    display: flex;
    align-items: center;
    gap: 0.875rem;
    min-height: 2.75rem;
    padding: 0 1rem;
    border-top: 1px solid var(--mk-line);
    font-size: 0.9375rem;
}

.b-drawer-row:last-child {
    border-bottom: 1px solid var(--mk-line);
}

.b-drawer-row[aria-current='page'] {
    box-shadow: inset 2px 0 0 var(--mk-signal);
}

.b-drawer-row:active {
    background: var(--mk-surface);
}

.b-drawer-user {
    margin-top: 1rem;
}

.b-drawer-enter-active {
    transition:
        opacity var(--mk-dur-short) var(--mk-ease-out),
        transform var(--mk-dur-short) var(--mk-ease-out);
    transform-origin: top;
}

.b-drawer-leave-active {
    transition:
        opacity var(--mk-dur-micro) var(--mk-ease-in),
        transform var(--mk-dur-micro) var(--mk-ease-in);
    transform-origin: top;
}

.b-drawer-enter-from,
.b-drawer-leave-to {
    opacity: 0;
    transform: scaleY(0.96);
}

.b-scrim {
    position: fixed;
    inset: 0;
    z-index: 30;
    background: var(--mk-scrim);
}

.b-scrim-enter-active,
.b-scrim-leave-active {
    transition: opacity var(--mk-dur-short) var(--mk-ease-out);
}

.b-scrim-enter-from,
.b-scrim-leave-to {
    opacity: 0;
}
</style>

<script setup lang="ts">
import {
    Bars3Icon,
    Cog6ToothIcon,
    PlusIcon,
    XMarkIcon,
} from '@heroicons/vue/24/outline';
import { Link } from '@inertiajs/vue3';
import { onMounted, onUnmounted, ref } from 'vue';
import AppLogoIcon from '../MockLogo.vue';
import { useMockNav } from '../useMockNav';
import { edit as profileEdit } from '@/routes/profile';

const { mainLinks, groupLinks, user, homeUrl, manageGroupsUrl } = useMockNav();

// Desktop: the guide collapses to a mini rail. Phone: a drop-down drawer.
const guideOpen = ref(true);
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
    <div class="a-shell" :data-guide="guideOpen ? 'full' : 'mini'">
        <header class="a-mast">
            <button
                type="button"
                class="a-icon-btn a-desk"
                :aria-label="guideOpen ? 'Collapse guide' : 'Expand guide'"
                :aria-expanded="guideOpen"
                @click="guideOpen = !guideOpen"
            >
                <Bars3Icon class="size-6" aria-hidden="true" />
            </button>
            <Link :href="homeUrl" class="a-brand">
                <AppLogoIcon class="size-7" />
                <span>Peristalsis</span>
            </Link>
            <div class="flex-1" />
            <Link
                v-if="user"
                :href="profileEdit().url"
                class="a-avatar a-desk"
                :aria-label="`Settings for ${user.name}`"
            >
                {{ user.name[0] }}
            </Link>
            <button
                type="button"
                class="a-icon-btn a-phone"
                :aria-expanded="drawerOpen"
                aria-controls="a-drawer"
                :aria-label="drawerOpen ? 'Close menu' : 'Open menu'"
                @click="drawerOpen = !drawerOpen"
            >
                <XMarkIcon
                    v-if="drawerOpen"
                    class="size-6"
                    aria-hidden="true"
                />
                <Bars3Icon v-else class="size-6" aria-hidden="true" />
            </button>

            <Transition name="a-drawer">
                <nav
                    v-if="drawerOpen"
                    id="a-drawer"
                    class="a-drawer a-phone"
                    aria-label="Main"
                >
                    <ul class="a-drawer-list">
                        <li v-for="link in mainLinks" :key="link.title">
                            <Link
                                :href="link.href"
                                class="a-drawer-link"
                                :aria-current="link.active ? 'page' : undefined"
                            >
                                <component
                                    :is="link.icon"
                                    class="size-6"
                                    aria-hidden="true"
                                />
                                {{ link.title }}
                            </Link>
                        </li>
                    </ul>
                    <h2 class="a-drawer-head">Groups</h2>
                    <ul class="a-drawer-list">
                        <li v-for="link in groupLinks" :key="link.href">
                            <Link :href="link.href" class="a-drawer-link">
                                <component
                                    :is="link.icon"
                                    class="size-6"
                                    aria-hidden="true"
                                />
                                <span class="flex-1 truncate">{{
                                    link.title
                                }}</span>
                                <span class="a-count">{{ link.count }}</span>
                            </Link>
                        </li>
                    </ul>
                    <ul class="a-drawer-list a-drawer-foot">
                        <li v-if="user">
                            <Link
                                :href="profileEdit().url"
                                class="a-drawer-link"
                            >
                                <Cog6ToothIcon
                                    class="size-6"
                                    aria-hidden="true"
                                />
                                Settings
                            </Link>
                        </li>
                    </ul>
                </nav>
            </Transition>
        </header>

        <Transition name="a-scrim">
            <button
                v-if="drawerOpen"
                type="button"
                class="a-scrim a-phone"
                aria-label="Close menu"
                tabindex="-1"
                @click="drawerOpen = false"
            />
        </Transition>

        <aside class="a-guide a-desk" aria-label="Guide">
            <nav aria-label="Main">
                <ul class="a-guide-list">
                    <li v-for="link in mainLinks" :key="link.title">
                        <Link
                            :href="link.href"
                            class="a-guide-link"
                            :aria-current="link.active ? 'page' : undefined"
                        >
                            <component
                                :is="link.icon"
                                class="a-guide-icon"
                                aria-hidden="true"
                            />
                            <span class="a-guide-label">{{ link.title }}</span>
                        </Link>
                    </li>
                </ul>
            </nav>
            <div class="a-guide-groups">
                <div class="a-guide-head">
                    <h2>Groups</h2>
                    <a
                        :href="manageGroupsUrl"
                        class="a-icon-btn a-icon-sm"
                        aria-label="Manage groups"
                    >
                        <PlusIcon class="size-4" aria-hidden="true" />
                    </a>
                </div>
                <ul class="a-guide-list">
                    <li v-for="link in groupLinks" :key="link.href">
                        <Link
                            :href="link.href"
                            class="a-guide-link"
                            :title="link.title"
                        >
                            <component
                                :is="link.icon"
                                class="a-guide-icon"
                                aria-hidden="true"
                            />
                            <span class="a-guide-label">{{ link.title }}</span>
                            <span class="a-count a-guide-label">{{
                                link.count
                            }}</span>
                        </Link>
                    </li>
                </ul>
            </div>
        </aside>

        <main class="a-main">
            <slot />
        </main>
    </div>
</template>

<style scoped>
.a-shell {
    --a-mast: 3.5rem;
    --a-guide: 15rem;
    min-height: 100dvh;
}

.a-shell[data-guide='mini'] {
    --a-guide: 4.5rem;
}

.a-shell .a-desk {
    display: none;
}

@media (min-width: 48rem) {
    .a-shell .a-desk {
        display: flex;
    }

    .a-shell .a-phone {
        display: none;
    }
}

.a-mast {
    position: sticky;
    top: 0;
    z-index: 40;
    display: flex;
    align-items: center;
    gap: 0.5rem;
    height: var(--a-mast);
    padding: 0 0.75rem 0 1rem;
    background: color-mix(in oklch, var(--mk-bg) 92%, transparent);
    backdrop-filter: blur(16px) saturate(1.4);
}

.a-brand {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    padding: 0.25rem 0.5rem;
    border-radius: var(--mk-r-control);
    font-family: var(--mk-font-display);
    font-size: 1.125rem;
    font-weight: 650;
    letter-spacing: -0.02em;
}

.a-icon-btn {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 2.5rem;
    height: 2.5rem;
    border-radius: 999px;
    color: var(--mk-ink);
    transition: background-color var(--mk-dur-micro) var(--mk-ease-out);
}

.a-icon-sm {
    width: 1.75rem;
    height: 1.75rem;
    color: var(--mk-ink-3);
}

.a-icon-btn:hover {
    background: var(--mk-surface-2);
}

.a-icon-btn:active {
    transform: scale(0.94);
}

.a-avatar {
    align-items: center;
    justify-content: center;
    width: 2rem;
    height: 2rem;
    border-radius: 999px;
    background: var(--mk-signal);
    color: var(--mk-signal-ink);
    font-size: 0.875rem;
    font-weight: 650;
}

/* Guide */
.a-guide {
    position: fixed;
    top: var(--a-mast);
    bottom: 0;
    left: 0;
    width: var(--a-guide);
    flex-direction: column;
    gap: 0.75rem;
    padding: 0.5rem 0.75rem 1rem;
    overflow-y: auto;
    scrollbar-width: thin;
    scrollbar-color: var(--mk-line-strong) transparent;
}

.a-guide-list {
    display: flex;
    flex-direction: column;
    gap: 0.125rem;
}

.a-guide-link {
    position: relative;
    display: flex;
    align-items: center;
    gap: 1.25rem;
    height: 2.5rem;
    padding: 0 0.75rem;
    border-radius: var(--mk-r-control);
    color: var(--mk-ink);
    font-size: 0.875rem;
    transition: background-color var(--mk-dur-micro) var(--mk-ease-out);
}

.a-guide-link:hover {
    background: var(--mk-surface-2);
}

.a-guide-link[aria-current='page'] {
    background: var(--mk-surface-2);
    font-weight: 600;
}

.a-guide-link[aria-current='page'] .a-guide-icon {
    color: var(--mk-signal);
}

.a-guide-icon {
    width: 1.375rem;
    height: 1.375rem;
    flex-shrink: 0;
}

.a-guide-label {
    min-width: 0;
    flex: 1;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.a-count {
    flex: none;
    color: var(--mk-ink-3);
    font-size: 0.75rem;
    font-variant-numeric: tabular-nums;
}

.a-guide-groups {
    padding-top: 0.75rem;
    border-top: 1px solid var(--mk-line);
}

.a-guide-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0 0.25rem 0.25rem 0.75rem;
}

.a-guide-head h2 {
    font-size: 1rem;
    font-weight: 600;
}

.a-shell[data-guide='mini'] .a-guide-label,
.a-shell[data-guide='mini'] .a-guide-head {
    display: none;
}

.a-shell[data-guide='mini'] .a-guide-link {
    justify-content: center;
    padding: 0;
}

.a-main {
    min-width: 0;
}

@media (min-width: 48rem) {
    .a-main {
        margin-left: var(--a-guide);
    }
}

/* Phone drawer: drops from the masthead, items cascade in. */
.a-drawer {
    position: absolute;
    top: 100%;
    right: 0;
    left: 0;
    max-height: calc(100dvh - var(--a-mast));
    overflow-y: auto;
    padding: 0.5rem 0.75rem 1rem;
    border-bottom: 1px solid var(--mk-line);
    background: var(--mk-bg);
    box-shadow: 0 24px 40px -24px var(--mk-shadow);
}

.a-drawer-list {
    display: flex;
    flex-direction: column;
}

.a-drawer-head {
    padding: 1rem 0.75rem 0.25rem;
    border-top: 1px solid var(--mk-line);
    margin-top: 0.5rem;
    font-size: 1rem;
    font-weight: 600;
}

.a-drawer-foot {
    margin-top: 0.5rem;
    padding-top: 0.5rem;
    border-top: 1px solid var(--mk-line);
}

.a-drawer-link {
    display: flex;
    align-items: center;
    gap: 1rem;
    min-height: 2.75rem;
    padding: 0 0.75rem;
    border-radius: var(--mk-r-control);
    font-size: 1rem;
}

.a-drawer-link:active,
.a-drawer-link[aria-current='page'] {
    background: var(--mk-surface-2);
}

.a-drawer-link[aria-current='page'] svg {
    color: var(--mk-signal);
}

.a-drawer-enter-active {
    transition:
        opacity var(--mk-dur-short) var(--mk-ease-out),
        transform var(--mk-dur-short) var(--mk-ease-out);
}

.a-drawer-leave-active {
    transition:
        opacity var(--mk-dur-micro) var(--mk-ease-in),
        transform var(--mk-dur-micro) var(--mk-ease-in);
}

.a-drawer-enter-from,
.a-drawer-leave-to {
    opacity: 0;
    transform: translateY(-0.5rem);
}

.a-scrim {
    position: fixed;
    inset: 0;
    z-index: 30;
    background: var(--mk-scrim);
}

.a-scrim-enter-active,
.a-scrim-leave-active {
    transition: opacity var(--mk-dur-short) var(--mk-ease-out);
}

.a-scrim-enter-from,
.a-scrim-leave-to {
    opacity: 0;
}
</style>

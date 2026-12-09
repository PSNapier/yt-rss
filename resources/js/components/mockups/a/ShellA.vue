<script setup lang="ts">
import {
    Bars3Icon,
    ChevronDoubleLeftIcon,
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

// Desktop: the guide collapses to a mini rail. Phone: a drawer from the left.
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

        <!-- One guide for both sizes: fixed rail on desktop, drawer on phone. -->
        <aside
            id="a-guide"
            class="a-guide"
            :data-open="drawerOpen || undefined"
            aria-label="Guide"
        >
            <div class="a-guide-top">
                <Link :href="homeUrl" class="a-brand">
                    <AppLogoIcon class="size-7 flex-none" />
                    <span class="a-guide-label">Peristalsis</span>
                </Link>
                <button
                    type="button"
                    class="a-icon-btn a-desk a-collapse"
                    :aria-label="guideOpen ? 'Collapse guide' : 'Expand guide'"
                    :aria-expanded="guideOpen"
                    @click="guideOpen = !guideOpen"
                >
                    <ChevronDoubleLeftIcon class="size-5" aria-hidden="true" />
                </button>
                <button
                    type="button"
                    class="a-icon-btn a-phone"
                    aria-label="Close menu"
                    @click="drawerOpen = false"
                >
                    <XMarkIcon class="size-6" aria-hidden="true" />
                </button>
            </div>

            <nav aria-label="Main">
                <ul class="a-guide-list">
                    <li v-for="link in mainLinks" :key="link.title">
                        <Link
                            :href="link.href"
                            class="a-guide-link"
                            :title="link.title"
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

            <Link
                v-if="user"
                :href="profileEdit().url"
                class="a-me"
                :title="`Settings for ${user.name}`"
            >
                <span class="a-avatar" aria-hidden="true">{{
                    user.name[0]
                }}</span>
                <span class="a-guide-label a-me-text">
                    <span class="a-me-name">{{ user.name }}</span>
                    <span class="a-me-sub">Settings</span>
                </span>
                <Cog6ToothIcon
                    class="a-me-gear size-5 flex-none"
                    aria-hidden="true"
                />
            </Link>
        </aside>

        <main class="a-main">
            <!-- The only sticky band: menu (phone), then the page's own bar. -->
            <div class="a-bar">
                <button
                    type="button"
                    class="a-icon-btn a-phone a-menu"
                    :aria-expanded="drawerOpen"
                    aria-controls="a-guide"
                    aria-label="Open menu"
                    @click="drawerOpen = true"
                >
                    <Bars3Icon class="size-6" aria-hidden="true" />
                </button>
                <slot name="bar" />
            </div>
            <slot />
        </main>
    </div>
</template>

<style scoped>
.a-shell {
    --a-guide: 15rem;
    --a-bar: 3.5rem;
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

.a-brand {
    display: flex;
    min-width: 0;
    flex: 1;
    align-items: center;
    gap: 0.625rem;
    height: 2.5rem;
    padding: 0 0.5rem;
    border-radius: var(--mk-r-control);
    font-family: var(--mk-font-display);
    font-size: 1.125rem;
    font-weight: 650;
    letter-spacing: -0.02em;
}

.a-icon-btn {
    display: flex;
    flex: none;
    align-items: center;
    justify-content: center;
    width: 2.75rem;
    height: 2.75rem;
    border-radius: 999px;
    color: var(--mk-ink);
    transition: background-color var(--mk-dur-micro) var(--mk-ease-out);
}

.a-icon-sm {
    width: 2rem;
    height: 2rem;
    color: var(--mk-ink-3);
}

.a-icon-btn:hover {
    background: var(--mk-surface-2);
}

.a-icon-btn:active {
    transform: scale(0.94);
}

.a-collapse {
    color: var(--mk-ink-3);
}

.a-shell[data-guide='mini'] .a-collapse svg {
    transform: rotate(180deg);
}

/* Guide */
.a-guide {
    position: fixed;
    top: 0;
    bottom: 0;
    left: 0;
    z-index: 50;
    display: flex;
    width: var(--a-guide);
    flex-direction: column;
    gap: 0.75rem;
    padding: 0.5rem 0.75rem 0.75rem;
    overflow-y: auto;
    background: var(--mk-bg);
    /* Mockup only: clears the floating Tweaks button. Drop in production. */
    padding-bottom: 4.5rem;
    scrollbar-width: thin;
    scrollbar-color: var(--mk-line-strong) transparent;
}

.a-guide-top {
    display: flex;
    align-items: center;
    gap: 0.25rem;
    height: var(--a-bar);
    margin: -0.5rem 0 0;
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
    height: 2.75rem;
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

/* Account: pinned to the foot of the guide. */
.a-me {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    margin-top: auto;
    padding: 0.5rem;
    border-top: 1px solid var(--mk-line);
    border-radius: var(--mk-r-control);
    color: var(--mk-ink-3);
    transition: background-color var(--mk-dur-micro) var(--mk-ease-out);
}

.a-me:hover {
    background: var(--mk-surface-2);
}

.a-avatar {
    display: flex;
    flex: none;
    align-items: center;
    justify-content: center;
    width: 2.25rem;
    height: 2.25rem;
    border-radius: 999px;
    background: var(--mk-signal);
    color: var(--mk-signal-ink);
    font-size: 0.875rem;
    font-weight: 650;
}

.a-me-text {
    display: flex;
    flex-direction: column;
}

.a-me-name {
    overflow: hidden;
    color: var(--mk-ink);
    font-size: 0.875rem;
    font-weight: 600;
    text-overflow: ellipsis;
}

.a-me-sub {
    font-size: 0.75rem;
}

.a-shell[data-guide='mini'] .a-me-gear,
.a-shell[data-guide='mini'] .a-guide-label,
.a-shell[data-guide='mini'] .a-guide-head {
    display: none;
}

.a-shell[data-guide='mini'] .a-guide-top {
    flex-direction: column;
    height: auto;
    margin: 0;
}

.a-shell[data-guide='mini'] .a-brand {
    flex: none;
    justify-content: center;
}

.a-shell[data-guide='mini'] .a-guide-link,
.a-shell[data-guide='mini'] .a-me {
    justify-content: center;
    padding-right: 0;
    padding-left: 0;
}

.a-main {
    min-width: 0;
}

@media (min-width: 48rem) {
    .a-main {
        margin-left: var(--a-guide);
    }
}

/* The single sticky band. Opaque, so nothing scrolls through it. */
.a-bar {
    position: sticky;
    top: 0;
    z-index: 40;
    display: flex;
    align-items: center;
    gap: 0.25rem;
    height: var(--a-bar);
    padding: 0 0.5rem;
    border-bottom: 1px solid var(--mk-line);
    background: var(--mk-bg);
}

@media (min-width: 48rem) {
    .a-bar {
        padding: 0 1.5rem;
    }
}

/* Phone: the guide becomes a drawer that slides in from the left. */
@media (max-width: 47.99rem) {
    .a-guide {
        width: min(20rem, 85%);
        box-shadow: 24px 0 48px -24px var(--mk-shadow);
        transform: translateX(-105%);
        transition: transform var(--mk-dur-short) var(--mk-ease-in);
    }

    .a-guide[data-open] {
        transform: none;
        transition: transform var(--mk-dur-long) var(--mk-ease-out);
    }
}

.a-scrim {
    position: fixed;
    inset: 0;
    z-index: 45;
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

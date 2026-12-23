<script setup lang="ts">
import { Bars3Icon, PlusIcon, XMarkIcon } from '@heroicons/vue/24/outline';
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
    <div class="d-shell">
        <!-- Phone bar -->
        <header class="d-top">
            <Link :href="homeUrl" class="d-brand">
                <MockLogo class="size-7" />
                <span>Peristalsis</span>
            </Link>
            <button
                type="button"
                class="d-burger d-press"
                :aria-expanded="drawerOpen"
                aria-controls="d-drawer"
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

            <Transition name="d-drawer">
                <nav
                    v-if="drawerOpen"
                    id="d-drawer"
                    class="d-drawer"
                    aria-label="Main"
                >
                    <Link
                        v-for="link in mainLinks"
                        :key="link.title"
                        :href="link.href"
                        class="d-navbtn d-press"
                        :aria-current="link.active ? 'page' : undefined"
                    >
                        <component
                            :is="link.icon"
                            class="size-5"
                            aria-hidden="true"
                        />
                        {{ link.title }}
                    </Link>
                    <h2 class="d-side-head">Groups</h2>
                    <Link
                        v-for="link in groupLinks"
                        :key="link.href"
                        :href="link.href"
                        class="d-group"
                    >
                        <component
                            :is="link.icon"
                            class="size-5"
                            aria-hidden="true"
                        />
                        <span class="flex-1 truncate">{{ link.title }}</span>
                        <span class="d-tag">{{ link.count }}</span>
                    </Link>
                    <Link v-if="user" :href="profileEdit().url" class="d-group">
                        <span class="d-avatar" aria-hidden="true">{{
                            user.name[0]
                        }}</span>
                        <span class="flex-1">Settings</span>
                    </Link>
                </nav>
            </Transition>
        </header>

        <Transition name="d-scrim">
            <button
                v-if="drawerOpen"
                type="button"
                class="d-scrim"
                aria-label="Close menu"
                tabindex="-1"
                @click="drawerOpen = false"
            />
        </Transition>

        <!-- Desktop side -->
        <aside class="d-side" aria-label="Sidebar">
            <Link :href="homeUrl" class="d-brand d-brand-block">
                <MockLogo class="size-8" />
                <span>Peristalsis</span>
            </Link>
            <nav class="d-side-nav" aria-label="Main">
                <Link
                    v-for="link in mainLinks"
                    :key="link.title"
                    :href="link.href"
                    class="d-navbtn d-press"
                    :aria-current="link.active ? 'page' : undefined"
                >
                    <component
                        :is="link.icon"
                        class="size-5"
                        aria-hidden="true"
                    />
                    {{ link.title }}
                </Link>
            </nav>
            <div class="d-side-groups">
                <div class="d-side-row">
                    <h2 class="d-side-head">Groups</h2>
                    <a
                        :href="manageGroupsUrl"
                        class="d-plus d-press"
                        aria-label="Manage groups"
                    >
                        <PlusIcon class="size-4" aria-hidden="true" />
                    </a>
                </div>
                <Link
                    v-for="link in groupLinks"
                    :key="link.href"
                    :href="link.href"
                    class="d-group"
                >
                    <component
                        :is="link.icon"
                        class="size-5"
                        aria-hidden="true"
                    />
                    <span class="flex-1 truncate">{{ link.title }}</span>
                    <span class="d-tag">{{ link.count }}</span>
                </Link>
            </div>
            <Link v-if="user" :href="profileEdit().url" class="d-user">
                <span class="d-avatar" aria-hidden="true">{{
                    user.name[0]
                }}</span>
                {{ user.name }}
            </Link>
        </aside>

        <main class="d-main">
            <slot />
        </main>
    </div>
</template>

<style scoped>
.d-shell {
    --d-b: 3px;
    --d-off: 5px;
    min-height: 100dvh;
    font-family: var(--mk-font-body);
}

/* Shared press mechanics: a solid offset shadow that the control sinks into. */
.d-press {
    border: var(--d-b) solid var(--mk-line);
    background: var(--mk-surface);
    box-shadow: var(--d-off) var(--d-off) 0 var(--mk-shadow);
    transition:
        transform var(--mk-dur-micro) var(--mk-ease-out),
        box-shadow var(--mk-dur-micro) var(--mk-ease-out),
        background-color var(--mk-dur-micro) var(--mk-ease-out);
}

.d-press:hover {
    transform: translate(-2px, -2px);
    box-shadow: calc(var(--d-off) + 2px) calc(var(--d-off) + 2px) 0
        var(--mk-shadow);
}

.d-press:active {
    transform: translate(var(--d-off), var(--d-off));
    box-shadow: 0 0 0 var(--mk-shadow);
}

.d-brand {
    display: flex;
    align-items: center;
    gap: 0.625rem;
    font-family: var(--mk-font-display);
    font-size: 1.25rem;
    letter-spacing: -0.01em;
}

/* Phone bar */
.d-top {
    position: sticky;
    top: 0;
    z-index: 40;
    display: flex;
    align-items: center;
    justify-content: space-between;
    height: 4rem;
    padding: 0 1rem;
    border-bottom: var(--d-b) solid var(--mk-line);
    background: var(--mk-block);
    color: var(--mk-block-ink);
}

.d-top .d-brand :deep(circle) {
    stroke: var(--mk-block-ink);
}

@media (min-width: 64rem) {
    .d-top {
        display: none;
    }
}

.d-burger {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 2.75rem;
    height: 2.75rem;
    border-color: var(--mk-block-ink);
    background: var(--mk-surface);
    color: var(--mk-ink);
}

.d-drawer {
    position: absolute;
    top: 100%;
    right: 0;
    left: 0;
    display: flex;
    max-height: calc(100dvh - 4rem);
    flex-direction: column;
    gap: 0.75rem;
    overflow-y: auto;
    padding: 1rem 1rem 1.5rem;
    border-bottom: var(--d-b) solid var(--mk-line);
    background: var(--mk-bg);
    color: var(--mk-ink);
}

.d-drawer > * {
    animation: d-drop var(--mk-dur-short) var(--mk-ease-out) both;
}

.d-drawer > :nth-child(2) {
    animation-delay: calc(var(--mk-stagger) * 1);
}
.d-drawer > :nth-child(3) {
    animation-delay: calc(var(--mk-stagger) * 2);
}
.d-drawer > :nth-child(n + 4) {
    animation-delay: calc(var(--mk-stagger) * 3);
}

@keyframes d-drop {
    from {
        opacity: 0;
        transform: translateY(-0.75rem);
    }
}

.d-drawer-enter-active,
.d-drawer-leave-active {
    transition: opacity var(--mk-dur-micro) var(--mk-ease-out);
}

.d-drawer-enter-from,
.d-drawer-leave-to {
    opacity: 0;
}

.d-scrim {
    position: fixed;
    inset: 0;
    z-index: 30;
    background: var(--mk-scrim);
}

@media (min-width: 64rem) {
    .d-scrim {
        display: none;
    }
}

.d-scrim-enter-active,
.d-scrim-leave-active {
    transition: opacity var(--mk-dur-short) var(--mk-ease-out);
}

.d-scrim-enter-from,
.d-scrim-leave-to {
    opacity: 0;
}

/* Desktop side */
.d-side {
    display: none;
}

@media (min-width: 64rem) {
    .d-side {
        position: fixed;
        top: 0;
        bottom: 0;
        left: 0;
        display: flex;
        width: 17rem;
        flex-direction: column;
        gap: 1.25rem;
        overflow-y: auto;
        padding: 1.25rem 1.25rem 1.5rem;
        border-right: var(--d-b) solid var(--mk-line);
        background: var(--mk-bg);
        scrollbar-width: thin;
        scrollbar-color: var(--mk-line) transparent;
    }

    .d-main {
        margin-left: 17rem;
    }
}

.d-brand-block {
    padding: 0.875rem 1rem;
    border: var(--d-b) solid var(--mk-line);
    background: var(--mk-block);
    color: var(--mk-block-ink);
    box-shadow: var(--d-off) var(--d-off) 0 var(--mk-shadow);
}

.d-brand-block :deep(circle) {
    stroke: var(--mk-block-ink);
}

.d-side-nav {
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
}

.d-navbtn {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    min-height: 2.75rem;
    padding: 0 0.875rem;
    font-weight: 700;
}

.d-navbtn[aria-current='page'] {
    background: var(--mk-signal);
    color: var(--mk-signal-ink);
}

.d-side-groups {
    display: flex;
    flex-direction: column;
    border: var(--d-b) solid var(--mk-line);
    background: var(--mk-surface);
}

.d-side-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0.5rem 0.5rem 0.5rem 0.875rem;
    border-bottom: var(--d-b) solid var(--mk-line);
}

.d-side-head {
    font-family: var(--mk-font-display);
    font-size: 1.125rem;
}

.d-drawer .d-side-head {
    margin-top: 0.5rem;
}

.d-plus {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 2rem;
    height: 2rem;
    --d-off: 3px;
    --d-b: 2px;
}

.d-group {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    min-height: 2.75rem;
    padding: 0 0.875rem;
    font-weight: 600;
    transition: background-color var(--mk-dur-micro) var(--mk-ease-out);
}

.d-side-groups .d-group + .d-group {
    border-top: 2px solid var(--mk-line);
}

.d-group:hover {
    background: var(--mk-block);
    color: var(--mk-block-ink);
}

.d-tag {
    min-width: 1.75rem;
    padding: 0 0.375rem;
    border: 2px solid currentColor;
    font-size: 0.75rem;
    font-weight: 700;
    text-align: center;
    font-variant-numeric: tabular-nums;
}

.d-user {
    display: flex;
    align-items: center;
    gap: 0.625rem;
    margin-top: auto;
    font-weight: 700;
}

.d-avatar {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 2rem;
    height: 2rem;
    border: var(--d-b) solid var(--mk-line);
    background: var(--mk-signal);
    color: var(--mk-signal-ink);
    font-family: var(--mk-font-display);
}

.d-main {
    min-width: 0;
}
</style>

<style scoped>
.mk[data-color='anaglyph'] .d-brand-block {
    box-shadow:
        -5px 5px 0 var(--mk-ana-r),
        5px 5px 0 var(--mk-ana-b);
}
</style>

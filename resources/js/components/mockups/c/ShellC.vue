<script setup lang="ts">
import { XMarkIcon } from '@heroicons/vue/24/outline';
import { Link } from '@inertiajs/vue3';
import { onMounted, onUnmounted, ref, watch } from 'vue';
import MockLogo from '../MockLogo.vue';
import { useMockNav } from '../useMockNav';
import { edit as profileEdit } from '@/routes/profile';

const { mainLinks, groupLinks, user, homeUrl, manageGroupsUrl } = useMockNav();
const open = ref(false);

const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
        open.value = false;
    }
};

// The overlay owns the screen, so the page behind it stops scrolling.
watch(open, (v) =>
    document.documentElement.classList.toggle('overflow-hidden', v),
);

onMounted(() => window.addEventListener('keydown', onKey));
onUnmounted(() => {
    window.removeEventListener('keydown', onKey);
    document.documentElement.classList.remove('overflow-hidden');
});
</script>

<template>
    <div class="c-shell">
        <header class="c-mast">
            <Link :href="homeUrl" class="c-brand">
                <MockLogo class="size-6" />
                Peristalsis
            </Link>
            <nav class="c-nav" aria-label="Main">
                <Link
                    v-for="link in mainLinks"
                    :key="link.title"
                    :href="link.href"
                    :aria-current="link.active ? 'page' : undefined"
                >
                    {{ link.title }}
                </Link>
            </nav>
            <button
                type="button"
                class="c-menu"
                :aria-expanded="open"
                aria-controls="c-overlay"
                @click="open = true"
            >
                Menu
            </button>
        </header>

        <Transition name="c-overlay">
            <div
                v-if="open"
                id="c-overlay"
                class="c-overlay"
                role="dialog"
                aria-modal="true"
                aria-label="Menu"
            >
                <div class="c-overlay-top">
                    <span class="c-brand">
                        <MockLogo class="size-6" />
                        Peristalsis
                    </span>
                    <button
                        type="button"
                        class="c-close"
                        aria-label="Close menu"
                        @click="open = false"
                    >
                        <XMarkIcon class="size-6" aria-hidden="true" />
                    </button>
                </div>
                <div class="c-overlay-body">
                    <nav aria-label="Main" class="c-big">
                        <Link
                            v-for="link in mainLinks"
                            :key="link.title"
                            :href="link.href"
                            :aria-current="link.active ? 'page' : undefined"
                            @click="open = false"
                        >
                            {{ link.title }}
                        </Link>
                    </nav>
                    <nav aria-label="Groups" class="c-groups">
                        <h2>Groups</h2>
                        <Link
                            v-for="link in groupLinks"
                            :key="link.href"
                            :href="link.href"
                            @click="open = false"
                        >
                            <span>{{ link.title }}</span>
                            <span class="c-num">{{ link.count }} channels</span>
                        </Link>
                        <a :href="manageGroupsUrl" class="c-manage"
                            >Manage groups</a
                        >
                        <Link
                            v-if="user"
                            :href="profileEdit().url"
                            class="c-manage"
                        >
                            Settings
                        </Link>
                    </nav>
                </div>
            </div>
        </Transition>

        <main>
            <slot />
        </main>
    </div>
</template>

<style scoped>
.c-shell {
    min-height: 100dvh;
}

.c-mast {
    position: sticky;
    top: 0;
    z-index: 40;
    display: flex;
    align-items: center;
    gap: 2rem;
    max-width: 90rem;
    height: 4rem;
    margin: 0 auto;
    padding: 0 1.25rem;
    background: var(--mk-bg);
}

@media (min-width: 48rem) {
    .c-mast {
        height: 4.5rem;
        padding: 0 2.5rem;
    }
}

.c-brand {
    display: flex;
    align-items: center;
    gap: 0.625rem;
    font-family: var(--mk-font-display);
    font-size: 1.375rem;
    font-weight: 600;
    letter-spacing: -0.01em;
}

.c-nav {
    display: none;
    gap: 1.75rem;
    margin-left: auto;
    font-size: 0.9375rem;
}

@media (min-width: 48rem) {
    .c-nav {
        display: flex;
    }
}

.c-nav a {
    position: relative;
    color: var(--mk-ink-2);
    transition: color var(--mk-dur-micro) var(--mk-ease-out);
}

.c-nav a:hover,
.c-nav a[aria-current='page'] {
    color: var(--mk-ink);
}

.c-nav a::after {
    content: '';
    position: absolute;
    right: 0;
    bottom: -0.375rem;
    left: 0;
    height: 1px;
    background: var(--mk-signal);
    transform: scaleX(0);
    transform-origin: left;
    transition: transform var(--mk-dur-short) var(--mk-ease-out);
}

.c-nav a:hover::after,
.c-nav a[aria-current='page']::after {
    transform: scaleX(1);
}

.c-menu {
    height: 2.5rem;
    margin-left: auto;
    padding: 0 1rem;
    border: 1px solid var(--mk-line-strong);
    border-radius: 999px;
    font-size: 0.875rem;
    transition:
        background-color var(--mk-dur-micro) var(--mk-ease-out),
        color var(--mk-dur-micro) var(--mk-ease-out);
}

@media (min-width: 48rem) {
    .c-menu {
        margin-left: 0;
    }
}

.c-menu:hover {
    background: var(--mk-ink);
    color: var(--mk-bg);
}

/* Full-screen programme overlay */
.c-overlay {
    position: fixed;
    inset: 0;
    z-index: 70;
    display: flex;
    flex-direction: column;
    overflow-y: auto;
    background: var(--mk-bg);
}

.c-overlay-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    height: 4rem;
    padding: 0 1.25rem;
}

@media (min-width: 48rem) {
    .c-overlay-top {
        height: 4.5rem;
        padding: 0 2.5rem;
    }
}

.c-close {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 2.75rem;
    height: 2.75rem;
    border: 1px solid var(--mk-line-strong);
    border-radius: 999px;
}

.c-overlay-body {
    display: grid;
    gap: 2.5rem;
    width: 100%;
    max-width: 90rem;
    margin: 0 auto;
    padding: 2rem 1.25rem 4rem;
}

@media (min-width: 64rem) {
    .c-overlay-body {
        grid-template-columns: minmax(0, 3fr) minmax(0, 2fr);
        padding: 4rem 2.5rem;
    }
}

.c-big {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
}

.c-big a {
    font-family: var(--mk-font-display);
    font-size: clamp(2.5rem, 7vw, 5.5rem);
    font-weight: 500;
    line-height: 1.08;
    letter-spacing: -0.03em;
    color: var(--mk-ink-2);
    transition: color var(--mk-dur-micro) var(--mk-ease-out);
    overflow-wrap: break-word;
    min-width: 0;
}

.c-big a:hover,
.c-big a[aria-current='page'] {
    color: var(--mk-ink);
}

.c-big a[aria-current='page'] {
    text-decoration: underline;
    text-decoration-color: var(--mk-signal);
    text-decoration-thickness: 2px;
    text-underline-offset: 0.12em;
}

.c-groups {
    display: flex;
    flex-direction: column;
}

.c-groups h2 {
    padding-bottom: 0.75rem;
    color: var(--mk-ink-3);
    font-size: 0.875rem;
}

.c-groups a {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 1rem;
    padding: 0.875rem 0;
    border-top: 1px solid var(--mk-line);
    font-family: var(--mk-font-display);
    font-size: 1.5rem;
}

.c-groups a:hover span:first-child {
    color: var(--mk-signal);
}

.c-num {
    color: var(--mk-ink-3);
    font-family: var(--mk-font-body);
    font-size: 0.875rem;
    font-variant-numeric: tabular-nums;
}

.c-groups .c-manage {
    font-family: var(--mk-font-body);
    font-size: 0.9375rem;
    color: var(--mk-ink-2);
}

/* Items rise in sequence as the overlay opens. */
.c-overlay-enter-active {
    transition: opacity var(--mk-dur-short) var(--mk-ease-out);
}

.c-overlay-leave-active {
    transition: opacity var(--mk-dur-micro) var(--mk-ease-in);
}

.c-overlay-enter-from,
.c-overlay-leave-to {
    opacity: 0;
}

.c-overlay .c-big a,
.c-overlay .c-groups a {
    animation: mk-rise var(--mk-dur-long) var(--mk-ease-out) both;
}

.c-overlay .c-big a:nth-child(2) {
    animation-delay: calc(var(--mk-stagger) * 2);
}

.c-overlay .c-big a:nth-child(3) {
    animation-delay: calc(var(--mk-stagger) * 4);
}

.c-overlay .c-groups a {
    animation-delay: calc(var(--mk-stagger) * 5);
}
</style>

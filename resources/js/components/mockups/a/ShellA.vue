<script setup lang="ts">
import {
    Bars3Icon,
    ChevronDoubleLeftIcon,
    Cog6ToothIcon,
    PlusIcon,
    XMarkIcon,
} from '@heroicons/vue/24/outline';
import { Link } from '@inertiajs/vue3';
import { computed, nextTick, onMounted, onUnmounted, ref } from 'vue';
import { edit as profileEdit } from '@/routes/profile';
import AppLogoIcon from '../MockLogo.vue';
import { useMockNav } from '../useMockNav';

const props = withDefaults(defineProps<{ mode?: 'morph' | 'drag' }>(), {
    mode: 'morph',
});

const { mainLinks, groupLinks, user, homeUrl, manageGroupsUrl } = useMockNav();

// Desktop: the guide collapses to a mini rail. Phone: a drawer from the left.
const mini = ref(false);
const drawerOpen = ref(false);

// Drag mode: full width in whole rems, snapping to the mini rail below SNAP.
const MIN = 11;
const MAX = 20;
const SNAP = 8;
const width = ref(15);
const dragging = ref(false);

const shell = ref<HTMLElement | null>(null);
const main = ref<HTMLElement | null>(null);

const cssVar = (name: string): string =>
    shell.value
        ? getComputedStyle(shell.value).getPropertyValue(name).trim()
        : '';

const ms = (raw: string): number =>
    raw.endsWith('ms') ? parseFloat(raw) : (parseFloat(raw) || 0) * 1000;

/**
 * Slide the page in step with the rail. The margin changes at once, then a
 * transform carries the page from where it was to where it now sits, so
 * nothing animates layout.
 */
const slideMain = async (change: () => void) => {
    const el = main.value;
    const before = el?.getBoundingClientRect().left ?? 0;
    change();
    await nextTick();

    if (!el) {
        return;
    }

    const dx = before - el.getBoundingClientRect().left;
    const duration = ms(cssVar('--mk-dur-long'));

    if (!dx || !duration) {
        return;
    }

    el.animate(
        [{ transform: `translateX(${dx}px)` }, { transform: 'translateX(0)' }],
        { duration, easing: cssVar('--mk-ease-out') || 'ease-out' },
    );
};

const setMini = (next: boolean) => {
    if (mini.value !== next) {
        void slideMain(() => (mini.value = next));
    }
};

const setWidth = (rem: number) => {
    const w = Math.round(Math.min(MAX, Math.max(MIN, rem)));

    if (mini.value) {
        void slideMain(() => {
            width.value = w;
            mini.value = false;
        });

        return;
    }

    width.value = w;
};

let startX = 0;
let moved = false;

const onGripDown = (e: PointerEvent) => {
    if (e.button !== 0) {
        return;
    }

    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    startX = e.clientX;
    moved = false;
    dragging.value = true;
};

const onGripMove = (e: PointerEvent) => {
    if (!dragging.value) {
        return;
    }

    if (!moved && Math.abs(e.clientX - startX) < 4) {
        return;
    }

    moved = true;
    const rem =
        e.clientX /
        parseFloat(getComputedStyle(document.documentElement).fontSize);

    if (rem < SNAP) {
        setMini(true);
    } else {
        setWidth(rem);
    }
};

const onGripUp = () => {
    if (dragging.value && !moved) {
        // A tap on the grip toggles the rail, which keeps it touch-friendly.
        setMini(!mini.value);
    }

    dragging.value = false;
};

const onGripKey = (e: KeyboardEvent) => {
    const keys: Record<string, () => void> = {
        ArrowLeft: () =>
            width.value > MIN && !mini.value
                ? (width.value -= 1)
                : setMini(true),
        ArrowRight: () =>
            mini.value ? setMini(false) : setWidth(width.value + 1),
        Home: () => setMini(true),
        End: () => setWidth(MAX),
    };

    if (keys[e.key]) {
        e.preventDefault();
        keys[e.key]();
    }
};

const gripText = computed(() =>
    mini.value ? 'Collapsed' : `${width.value} rem wide`,
);

const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
        drawerOpen.value = false;
    }
};

onMounted(() => window.addEventListener('keydown', onKey));
onUnmounted(() => window.removeEventListener('keydown', onKey));
</script>

<template>
    <div
        ref="shell"
        class="a-shell"
        :data-guide="mini ? 'mini' : 'full'"
        :data-mode="props.mode"
        :data-w="props.mode === 'drag' ? width : undefined"
        :data-dragging="dragging || undefined"
    >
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
                <Link
                    :href="homeUrl"
                    class="a-brand"
                    :tabindex="mini && props.mode === 'morph' ? -1 : undefined"
                >
                    <AppLogoIcon class="a-logo" />
                    <span class="a-fade a-brand-name">Peristalsis</span>
                </Link>
                <!-- Morph: the chevron slides into the logo on collapse and
                     grows back out of it on hover. -->
                <button
                    v-if="props.mode === 'morph'"
                    type="button"
                    class="a-icon-btn a-desk a-collapse"
                    :aria-label="mini ? 'Expand guide' : 'Collapse guide'"
                    :aria-expanded="!mini"
                    aria-controls="a-guide"
                    :title="mini ? 'Expand guide' : 'Collapse guide'"
                    @click="setMini(!mini)"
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
                            <span class="a-fade a-guide-label">{{
                                link.title
                            }}</span>
                        </Link>
                    </li>
                </ul>
            </nav>

            <div class="a-guide-groups">
                <div class="a-guide-head a-fade">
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
                            <span class="a-fade a-guide-label">{{
                                link.title
                            }}</span>
                            <span class="a-fade a-count">{{ link.count }}</span>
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
                <span class="a-fade a-guide-label a-me-text">
                    <span class="a-me-name">{{ user.name }}</span>
                    <span class="a-me-sub">Settings</span>
                </span>
                <Cog6ToothIcon
                    class="a-fade size-5 flex-none"
                    aria-hidden="true"
                />
            </Link>
        </aside>

        <!-- Drag: the guide's edge is the control. Drag it, tap it, or use
             the arrow keys. Below the snap point it settles into the rail. -->
        <button
            v-if="props.mode === 'drag'"
            type="button"
            class="a-grip a-desk"
            aria-label="Resize guide"
            :aria-description="`${gripText}. Drag, tap or use the arrow keys.`"
            aria-controls="a-guide"
            :aria-expanded="!mini"
            :title="gripText"
            @pointerdown="onGripDown"
            @pointermove="onGripMove"
            @pointerup="onGripUp"
            @pointercancel="dragging = false"
            @keydown="onGripKey"
        >
            <span class="a-grip-pill" aria-hidden="true" />
        </button>

        <main ref="main" class="a-main">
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
/*
 * Rail geometry. Every icon centre sits 2.25rem from the left edge in both
 * states, so collapsing only clips and fades: nothing moves vertically and
 * no icon shifts sideways.
 */
.a-shell {
    --a-full: 15rem;
    --a-mini: 4.5rem;
    --a-guide: var(--a-full);
    --a-bar: 3.5rem;
    min-height: 100dvh;
}

.a-shell[data-guide='mini'] {
    --a-guide: var(--a-mini);
}

.a-shell[data-w='11'] {
    --a-full: 11rem;
}

.a-shell[data-w='12'] {
    --a-full: 12rem;
}

.a-shell[data-w='13'] {
    --a-full: 13rem;
}

.a-shell[data-w='14'] {
    --a-full: 14rem;
}

.a-shell[data-w='15'] {
    --a-full: 15rem;
}

.a-shell[data-w='16'] {
    --a-full: 16rem;
}

.a-shell[data-w='17'] {
    --a-full: 17rem;
}

.a-shell[data-w='18'] {
    --a-full: 18rem;
}

.a-shell[data-w='19'] {
    --a-full: 19rem;
}

.a-shell[data-w='20'] {
    --a-full: 20rem;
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
    position: relative;
    display: flex;
    min-width: 0;
    flex: 1;
    align-items: center;
    gap: 0.625rem;
    height: 2.5rem;
    padding: 0 0.625rem;
    border-radius: var(--mk-r-control);
    font-family: var(--mk-font-display);
    font-size: 1.125rem;
    font-weight: 650;
    letter-spacing: -0.02em;
}

.a-logo {
    width: 1.75rem;
    height: 1.75rem;
    flex: none;
    transition:
        opacity var(--mk-dur-short) var(--mk-ease-out),
        transform var(--mk-dur-short) var(--mk-ease-out);
}

.a-brand-name {
    overflow: hidden;
    white-space: nowrap;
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
    scale: 0.94;
}

/* Guide */
.a-guide {
    position: fixed;
    top: 0;
    bottom: 0;
    left: 0;
    z-index: 50;
    display: flex;
    width: var(--a-full);
    flex-direction: column;
    gap: 0.75rem;
    padding: 0.5rem 0.75rem 0.75rem;
    overflow-x: hidden;
    overflow-y: auto;
    background: var(--mk-bg);
    /* Mockup only: clears the floating Tweaks button. Drop in production. */
    padding-bottom: 4.5rem;
    scrollbar-width: thin;
    scrollbar-color: var(--mk-line-strong) transparent;
}

.a-guide-top {
    position: relative;
    display: flex;
    flex: none;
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

/* Link backgrounds are a clipped layer, so in the rail they shrink to a
   3rem pill around the icon instead of being cut off by the rail edge. */
.a-guide-link,
.a-me {
    position: relative;
    isolation: isolate;
    display: flex;
    align-items: center;
    color: var(--mk-ink);
}

.a-guide-link::before,
.a-me::before {
    position: absolute;
    inset: 0;
    z-index: -1;
    border-radius: var(--mk-r-control);
    background: var(--mk-surface-2);
    clip-path: inset(0 0 0 0 round var(--mk-r-control));
    opacity: 0;
    content: '';
    transition:
        opacity var(--mk-dur-micro) var(--mk-ease-out),
        clip-path var(--mk-dur-long) var(--mk-ease-out);
}

.a-guide-link:hover::before,
.a-guide-link[aria-current='page']::before,
.a-me:hover::before {
    opacity: 1;
}

.a-guide-link {
    gap: 1.25rem;
    height: 2.75rem;
    padding: 0 0.75rem 0 0.8125rem;
    font-size: 0.875rem;
}

.a-guide-link[aria-current='page'] {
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
    white-space: nowrap;
}

/* Account: pinned to the foot of the guide. */
.a-me {
    flex: none;
    gap: 0.75rem;
    margin-top: auto;
    padding: 0.5rem 0.5rem 0.5rem 0.375rem;
    border-top: 1px solid var(--mk-line);
    color: var(--mk-ink-3);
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

.a-main {
    min-width: 0;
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
    .a-shell {
        overflow-x: clip;
    }

    .a-main {
        margin-left: var(--a-guide);
    }

    .a-bar {
        padding: 0 1.5rem;
    }

    /* The rail is the full guide, clipped. The clip animates, the width
       never does. */
    .a-guide {
        clip-path: inset(0 0 0 0);
        transition: clip-path var(--mk-dur-long) var(--mk-ease-out);
    }

    .a-shell[data-guide='mini'] .a-guide {
        clip-path: inset(0 calc(var(--a-full) - var(--a-mini)) 0 0);
    }

    .a-shell[data-guide='mini'] .a-guide-link::before,
    .a-shell[data-guide='mini'] .a-me::before {
        clip-path: inset(0 calc(100% - 3rem) 0 0 round var(--mk-r-control));
    }

    /* Labels leave first and return late, so the rail never shows them
       half cut by the clip. */
    .a-fade {
        transition:
            opacity var(--mk-dur-short) var(--mk-ease-out)
                calc(var(--mk-dur-long) * 0.3),
            translate var(--mk-dur-long) var(--mk-ease-out),
            visibility 0s linear 0s;
    }

    .a-shell[data-guide='mini'] .a-fade {
        visibility: hidden;
        opacity: 0;
        translate: -0.75rem 0;
        transition:
            opacity var(--mk-dur-micro) var(--mk-ease-out),
            translate var(--mk-dur-long) var(--mk-ease-out),
            visibility 0s linear var(--mk-dur-micro);
    }

    /* Morph: the chevron rides to the logo and folds into it. Its centre
       travels from the right edge of the full guide to the logo centre. */
    .a-collapse {
        position: absolute;
        top: calc(50% - 1.375rem);
        right: 0;
        z-index: 1;
        color: var(--mk-ink-3);
        transition:
            background-color var(--mk-dur-micro) var(--mk-ease-out),
            translate var(--mk-dur-long) var(--mk-ease-out),
            opacity var(--mk-dur-short) var(--mk-ease-out);
    }

    .a-collapse svg {
        transition: rotate var(--mk-dur-long) var(--mk-ease-out);
    }

    .a-shell[data-mode='morph'] .a-brand {
        padding-right: 3rem;
    }

    .a-shell[data-guide='mini'] .a-collapse {
        opacity: 0;
        translate: calc(4.375rem - var(--a-full)) 0;
        color: var(--mk-ink);
        transition:
            background-color var(--mk-dur-micro) var(--mk-ease-out),
            translate var(--mk-dur-long) var(--mk-ease-out),
            opacity var(--mk-dur-long) var(--mk-ease-in);
    }

    .a-shell[data-guide='mini'] .a-collapse svg {
        rotate: 180deg;
        transition: rotate 0s linear var(--mk-dur-long);
    }

    /* In the rail, hovering the logo swaps it for the embiggening chevron. */
    .a-shell[data-guide='mini'] .a-guide-top:hover .a-collapse,
    .a-shell[data-guide='mini'] .a-collapse:focus-visible {
        opacity: 1;
        transition:
            background-color var(--mk-dur-micro) var(--mk-ease-out),
            opacity var(--mk-dur-short) var(--mk-ease-out);
    }

    .a-shell[data-guide='mini'] .a-guide-top:hover .a-collapse svg,
    .a-shell[data-guide='mini'] .a-collapse:focus-visible svg {
        animation: a-nudge var(--mk-dur-long) var(--mk-ease-out);
    }

    .a-shell[data-mode='morph'][data-guide='mini'] .a-guide-top:hover .a-logo,
    .a-shell[data-mode='morph'][data-guide='mini']
        .a-guide-top:has(.a-collapse:focus-visible)
        .a-logo {
        opacity: 0;
        transform: scale(0.5);
    }
}

@keyframes a-nudge {
    from {
        translate: -0.375rem 0;
        scale: 0.6;
    }
}

/* Drag: the guide's right edge. A hairline at rest, a signal line and a
   pill while hovered or held. */
.a-grip {
    position: fixed;
    top: 0;
    bottom: 0;
    left: -0.5rem;
    z-index: 55;
    width: 1rem;
    align-items: center;
    justify-content: center;
    cursor: col-resize;
    touch-action: none;
    translate: var(--a-guide) 0;
    transition: translate var(--mk-dur-long) var(--mk-ease-out);
}

.a-grip::before {
    position: absolute;
    top: 0;
    bottom: 0;
    left: calc(50% - 1px);
    width: 1px;
    background: var(--mk-line);
    content: '';
    transition: background-color var(--mk-dur-micro) var(--mk-ease-out);
}

.a-grip-pill {
    position: relative;
    width: 0.375rem;
    height: 2.5rem;
    border-radius: 999px;
    background: var(--mk-signal);
    opacity: 0;
    scale: 1 0.6;
    transition:
        opacity var(--mk-dur-micro) var(--mk-ease-out),
        scale var(--mk-dur-short) var(--mk-ease-out);
}

.a-grip:hover::before,
.a-grip:focus-visible::before,
.a-shell[data-dragging] .a-grip::before {
    background: var(--mk-signal);
}

.a-grip:hover .a-grip-pill,
.a-grip:focus-visible .a-grip-pill,
.a-shell[data-dragging] .a-grip-pill {
    opacity: 1;
    scale: 1;
}

.a-shell[data-dragging] {
    cursor: col-resize;
    user-select: none;
}

.a-shell[data-dragging] .a-grip {
    transition: none;
}

@media (pointer: coarse) {
    .a-grip {
        left: -1rem;
        width: 2rem;
    }

    .a-grip-pill {
        opacity: 1;
        scale: 1;
        background: var(--mk-line-strong);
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

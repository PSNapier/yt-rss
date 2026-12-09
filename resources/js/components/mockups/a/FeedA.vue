<script setup lang="ts">
import {
    EyeIcon,
    FunnelIcon,
    StarIcon,
    UserMinusIcon,
} from '@heroicons/vue/24/outline';
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue';
import { useInfiniteSentinel, useMockupFeed } from '../useMockupFeed';
import type { MockFeedProps } from '../useMockupFeed';
import MockLogo from '../MockLogo.vue';
import TickNumber from '../TickNumber.vue';
import CardA from './CardA.vue';
import ShellA from './ShellA.vue';

const props = defineProps<{ feedProps: MockFeedProps }>();

const feed = useMockupFeed(props.feedProps);
const {
    buckets,
    loaded,
    items,
    visible,
    loadingMore,
    capOn,
    starredOnly,
    showWatched,
    unsubActive,
    unsubSelected,
} = feed;

// The month in view is named in the sticky bar, so section heads can scroll
// away with the grid instead of floating over thumbnails.
const currentId = ref<string | null>(null);
const current = computed(
    () =>
        buckets.value.find((b) => b.id === currentId.value) ??
        buckets.value[0] ??
        null,
);
let bucketObserver: IntersectionObserver | null = null;
const observeBuckets = () => {
    bucketObserver?.disconnect();
    bucketObserver = new IntersectionObserver(
        (entries) => {
            for (const e of entries) {
                if (e.isIntersecting) {
                    currentId.value = (e.target as HTMLElement).dataset.bucket!;
                }
            }
        },
        { rootMargin: '-64px 0px -85% 0px' },
    );
    document
        .querySelectorAll<HTMLElement>('[data-bucket]')
        .forEach((el) => bucketObserver!.observe(el));
};
onMounted(observeBuckets);
watch(
    () => buckets.value.map((b) => b.id).join(),
    () => nextTick(observeBuckets),
);
onUnmounted(() => bucketObserver?.disconnect());

const sentinel = ref<HTMLElement | null>(null);
useInfiniteSentinel(sentinel, feed.loadMore);

const menuId = ref<string | null>(null);
const closeMenu = () => (menuId.value = null);
onMounted(() => document.addEventListener('click', closeMenu));
onUnmounted(() => document.removeEventListener('click', closeMenu));

const confirming = ref(false);
const removeSelected = () => {
    if (!confirming.value) {
        confirming.value = true;

        return;
    }

    feed.confirmUnsub();
    confirming.value = false;
};

const chips = [
    { key: 'cap', label: 'Latest per channel', icon: FunnelIcon, on: capOn },
    { key: 'star', label: 'Starred only', icon: StarIcon, on: starredOnly },
    { key: 'watched', label: 'Show watched', icon: EyeIcon, on: showWatched },
];

const stats = () => props.feedProps.stats;
const watchedCount = computed(
    () => items.filter((v) => v.user_state === 'watched').length,
);
</script>

<template>
    <ShellA>
        <template #bar>
            <p v-if="current" class="a-now" aria-live="polite">
                {{ current.label }}
                <span>{{ current.items.length }}</span>
            </p>
            <div class="a-chipbar" role="toolbar" aria-label="Feed filters">
                <button
                    v-for="chip in chips"
                    :key="chip.key"
                    type="button"
                    class="a-chip"
                    :aria-pressed="chip.on.value"
                    @click="chip.on.value = !chip.on.value"
                >
                    <component
                        :is="chip.icon"
                        class="size-4"
                        aria-hidden="true"
                    />
                    {{ chip.label }}
                </button>
                <span class="a-chip-sep" aria-hidden="true" />
                <button
                    type="button"
                    class="a-chip a-chip-danger"
                    :aria-pressed="unsubActive"
                    @click="
                        feed.toggleUnsubMode();
                        confirming = false;
                    "
                >
                    <UserMinusIcon class="size-4" aria-hidden="true" />
                    Unsubscribe
                </button>
            </div>
        </template>
        <div class="a-page">
            <header class="a-head">
                <div class="a-id">
                    <span class="a-id-mark" aria-hidden="true">
                        <MockLogo class="size-9" />
                    </span>
                    <div class="min-w-0">
                        <h1 class="mk-ana">All videos</h1>
                        <p v-if="stats()" class="a-id-sub">
                            {{ stats()!.channel_count }} channels,
                            {{ stats()!.starred_count }} starred
                        </p>
                        <p
                            v-else
                            class="a-id-sub a-sub-skel mk-skel"
                            aria-hidden="true"
                        />
                    </div>
                </div>
                <dl class="a-figs">
                    <div>
                        <dt>Showing</dt>
                        <dd><TickNumber :value="visible.length" /></dd>
                    </div>
                    <div>
                        <dt>Watched</dt>
                        <dd><TickNumber :value="watchedCount" /></dd>
                    </div>
                    <div
                        v-if="stats()?.most_watched.all_time"
                        class="a-fig-wide"
                    >
                        <dt>Most watched</dt>
                        <dd>
                            <span class="a-fig-name">{{
                                stats()!.most_watched.all_time!.name
                            }}</span>
                            <span class="a-fig-unit"
                                >{{
                                    stats()!.most_watched.all_time!.count
                                }}
                                watched</span
                            >
                        </dd>
                    </div>
                    <div
                        v-if="stats()?.most_watched.last_30_days"
                        class="a-fig-wide"
                    >
                        <dt>Last 30 days</dt>
                        <dd>
                            <span class="a-fig-name">{{
                                stats()!.most_watched.last_30_days!.name
                            }}</span>
                            <span class="a-fig-unit"
                                >{{
                                    stats()!.most_watched.last_30_days!.count
                                }}
                                watched</span
                            >
                        </dd>
                    </div>
                </dl>
            </header>

            <!-- Loading: skeletons in the shape of the cards. -->
            <div
                v-if="!loaded && items.length === 0"
                class="mk-grid"
                aria-label="Loading videos"
            >
                <div v-for="n in 8" :key="n" class="flex flex-col gap-3">
                    <div class="a-skel-thumb mk-skel" />
                    <div class="flex gap-3">
                        <div class="a-skel-avatar mk-skel" />
                        <div class="flex flex-1 flex-col gap-2">
                            <div class="a-skel-line mk-skel" />
                            <div class="a-skel-line a-skel-short mk-skel" />
                        </div>
                    </div>
                </div>
            </div>

            <div v-else-if="items.length === 0" class="a-empty">
                <h2>No videos yet</h2>
                <p>Subscribe to a few channels and their uploads land here.</p>
            </div>

            <div v-else-if="buckets.length === 0" class="a-empty">
                <h2>Nothing matches these filters</h2>
                <p>
                    Every loaded video is watched or from an unstarred channel.
                </p>
                <button
                    type="button"
                    class="a-chip"
                    @click="
                        showWatched = true;
                        starredOnly = false;
                        capOn = false;
                    "
                >
                    Clear filters
                </button>
            </div>

            <section
                v-for="bucket in buckets"
                :key="bucket.id"
                class="a-bucket"
                :data-bucket="bucket.id"
            >
                <div class="a-bucket-head">
                    <h2>{{ bucket.label }}</h2>
                    <span>{{ bucket.items.length }} videos</span>
                </div>
                <TransitionGroup
                    tag="div"
                    name="a-card"
                    class="mk-grid mk-rise"
                >
                    <CardA
                        v-for="video in bucket.items"
                        :key="video.youtube_video_id"
                        :video="video"
                        :feed="feed"
                        :menu-open="menuId === video.youtube_video_id"
                        @menu="(id) => (menuId = id)"
                    />
                </TransitionGroup>
            </section>

            <div ref="sentinel" class="h-10" />
            <div v-if="loadingMore" class="mk-grid">
                <div v-for="n in 4" :key="n" class="a-skel-thumb mk-skel" />
            </div>
        </div>

        <Transition name="a-bar">
            <div
                v-if="unsubActive"
                class="a-unsub"
                role="region"
                aria-label="Unsubscribe selection"
            >
                <p>
                    <strong>{{ unsubSelected.size }}</strong>
                    {{ unsubSelected.size === 1 ? 'channel' : 'channels' }}
                    selected
                </p>
                <button
                    type="button"
                    class="a-unsub-ghost"
                    :disabled="unsubSelected.size === 0"
                    @click="
                        unsubSelected.clear();
                        confirming = false;
                    "
                >
                    Clear
                </button>
                <button
                    type="button"
                    class="a-unsub-go"
                    :disabled="unsubSelected.size === 0"
                    @click="removeSelected"
                >
                    {{ confirming ? 'Confirm unsubscribe' : 'Unsubscribe' }}
                </button>
                <button
                    type="button"
                    class="a-unsub-ghost"
                    @click="
                        feed.toggleUnsubMode();
                        confirming = false;
                    "
                >
                    Done
                </button>
            </div>
        </Transition>
    </ShellA>
</template>

<style scoped>
.a-page {
    max-width: 120rem;
    margin: 0 auto;
    padding: 0 1rem 6rem;
}

@media (min-width: 48rem) {
    .a-page {
        padding: 0 1.5rem 6rem;
    }
}

/* Bar: the month in view, then the filters. Lives in the shell's one
   sticky band. */
.a-now {
    display: none;
    flex: none;
    align-items: baseline;
    gap: 0.5rem;
    padding-right: 1rem;
    margin-right: 0.25rem;
    border-right: 1px solid var(--mk-line);
    font-family: var(--mk-font-display);
    font-size: 1rem;
    font-weight: 650;
    letter-spacing: -0.01em;
    white-space: nowrap;
}

.a-now span {
    color: var(--mk-ink-3);
    font-size: 0.8125rem;
    font-weight: 450;
    font-variant-numeric: tabular-nums;
}

@media (min-width: 64rem) {
    .a-now {
        display: flex;
    }
}

.a-chipbar {
    display: flex;
    min-width: 0;
    flex: 1;
    gap: 0.5rem;
    padding: 0.25rem;
    overflow-x: auto;
    scrollbar-width: none;
}

.a-chip {
    display: flex;
    flex: none;
    align-items: center;
    gap: 0.5rem;
    height: 2.5rem;
    padding: 0 1rem;
    border-radius: var(--mk-r-control);
    background: var(--mk-surface-2);
    color: var(--mk-ink);
    font-size: 0.875rem;
    font-weight: 550;
    white-space: nowrap;
    transition:
        background-color var(--mk-dur-micro) var(--mk-ease-out),
        color var(--mk-dur-micro) var(--mk-ease-out);
}

.a-chip:hover {
    background: var(--mk-line-strong);
}

.a-chip:active {
    transform: scale(0.97);
}

.a-chip[aria-pressed='true'] {
    background: var(--mk-ink);
    color: var(--mk-bg);
}

.a-chip-danger[aria-pressed='true'] {
    background: var(--mk-signal);
    color: var(--mk-signal-ink);
}

.a-chip-sep {
    flex: none;
    width: 1px;
    margin: 0.25rem 0;
    background: var(--mk-line);
}

.a-head {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 1.5rem 3rem;
    padding: 1.75rem 0 2.25rem;
}

/* Identity row: YouTube's channel header, avatar beside the name. */
.a-id {
    display: flex;
    min-width: 0;
    align-items: center;
    gap: 1.25rem;
}

.a-id-mark {
    display: flex;
    flex: none;
    align-items: center;
    justify-content: center;
    width: 4.5rem;
    height: 4.5rem;
    border-radius: 999px;
    background: var(--mk-surface-2);
}

.a-head h1 {
    font-family: var(--mk-font-display);
    font-size: 2.25rem;
    font-weight: 700;
    line-height: 1.05;
    letter-spacing: -0.035em;
    text-wrap: balance;
    overflow-wrap: break-word;
    min-width: 0;
}

.a-id-sub {
    margin-top: 0.375rem;
    color: var(--mk-ink-2);
    font-size: 0.875rem;
}

.a-sub-skel {
    width: 9rem;
    height: 1rem;
}

/* Figures: tabular, hairline-separated, real values only. */
.a-figs {
    display: flex;
    flex-wrap: wrap;
    border: 1px solid var(--mk-line);
    border-radius: var(--mk-r-card);
}

.a-figs > div {
    display: flex;
    min-width: 0;
    flex-direction: column;
    justify-content: center;
    gap: 0.25rem;
    padding: 0.75rem 1.25rem;
}

.a-figs > div + div {
    border-left: 1px solid var(--mk-line);
}

.a-figs dt {
    color: var(--mk-ink-3);
    font-size: 0.75rem;
}

.a-figs dd {
    font-size: 1.375rem;
    font-weight: 650;
    line-height: 1.1;
    letter-spacing: -0.02em;
    font-variant-numeric: tabular-nums;
}

.a-fig-wide dd {
    display: flex;
    flex-direction: column;
    font-size: 0.9375rem;
    letter-spacing: -0.01em;
}

.a-fig-name {
    max-width: 11rem;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.a-fig-unit {
    color: var(--mk-ink-3);
    font-size: 0.75rem;
    font-weight: 450;
    letter-spacing: 0;
}

@media (max-width: 47.99rem) {
    .a-id-mark {
        width: 3.5rem;
        height: 3.5rem;
    }

    .a-head h1 {
        font-size: 1.75rem;
    }

    .a-figs {
        width: 100%;
    }

    .a-figs > div {
        flex: 1;
        padding: 0.625rem 0.875rem;
    }

    .a-figs > .a-fig-wide {
        display: none;
    }
}

.a-bucket + .a-bucket {
    margin-top: 3rem;
}

.a-bucket-head {
    display: flex;
    align-items: baseline;
    gap: 0.75rem;
    margin-bottom: 1rem;
    font-family: var(--mk-font-display);
    font-size: 1.25rem;
    font-weight: 650;
    letter-spacing: -0.02em;
    overflow-wrap: break-word;
    min-width: 0;
    text-wrap: balance;
}

.a-bucket-head h2 {
    font-size: inherit;
    font-weight: inherit;
}

.a-bucket-head span {
    color: var(--mk-ink-3);
    font-family: var(--mk-font-body);
    font-size: 0.875rem;
    font-weight: 450;
    letter-spacing: 0;
    font-variant-numeric: tabular-nums;
}

.a-empty {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 0.75rem;
    max-width: 32rem;
    padding: 4rem 0;
}

.a-empty h2 {
    font-family: var(--mk-font-display);
    font-size: 1.5rem;
    font-weight: 650;
}

.a-empty p {
    color: var(--mk-ink-2);
}

.a-skel-thumb {
    aspect-ratio: 16 / 9;
    border-radius: var(--mk-r-thumb);
}

.a-skel-avatar {
    width: 2.25rem;
    height: 2.25rem;
    border-radius: 999px;
}

.a-skel-line {
    height: 0.875rem;
    border-radius: 0.25rem;
}

.a-skel-short {
    width: 60%;
}

/* Removed cards fade and collapse their slot. */
.a-card-leave-active {
    transition:
        opacity var(--mk-dur-short) var(--mk-ease-in),
        transform var(--mk-dur-short) var(--mk-ease-in);
}

.a-card-leave-to {
    opacity: 0;
    transform: scale(0.96);
}

.a-card-move {
    transition: transform var(--mk-dur-long) var(--mk-ease-out);
}

/* Unsubscribe bar */
.a-unsub {
    position: fixed;
    bottom: 1.25rem;
    left: 50%;
    z-index: 60;
    display: flex;
    align-items: center;
    gap: 0.5rem;
    padding: 0.5rem 0.5rem 0.5rem 1.25rem;
    border-radius: 999px;
    background: var(--mk-surface-2);
    box-shadow: 0 12px 28px -14px var(--mk-shadow);
    transform: translateX(-50%);
}

.a-unsub p {
    margin-right: 0.5rem;
    font-size: 0.875rem;
    white-space: nowrap;
}

.a-unsub button {
    height: 2.25rem;
    padding: 0 1rem;
    border-radius: 999px;
    font-size: 0.875rem;
    font-weight: 600;
    white-space: nowrap;
}

.a-unsub-ghost:hover {
    background: var(--mk-surface-2);
}

.a-unsub-go {
    background: var(--mk-signal);
    color: var(--mk-signal-ink);
}

.a-unsub-go:hover {
    background: var(--mk-signal-deep);
}

.a-unsub button:disabled {
    opacity: 0.45;
    cursor: not-allowed;
}

.a-bar-enter-active {
    transition:
        opacity var(--mk-dur-short) var(--mk-ease-out),
        transform var(--mk-dur-short) var(--mk-ease-out);
}

.a-bar-leave-active {
    transition:
        opacity var(--mk-dur-micro) var(--mk-ease-in),
        transform var(--mk-dur-micro) var(--mk-ease-in);
}

.a-bar-enter-from,
.a-bar-leave-to {
    opacity: 0;
    transform: translate(-50%, 1rem);
}
</style>

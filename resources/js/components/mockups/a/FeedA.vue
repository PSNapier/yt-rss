<script setup lang="ts">
import {
    EyeIcon,
    FunnelIcon,
    StarIcon,
    UserMinusIcon,
} from '@heroicons/vue/24/outline';
import { onMounted, onUnmounted, ref } from 'vue';
import { useInfiniteSentinel, useMockupFeed } from '../useMockupFeed';
import type { MockFeedProps } from '../useMockupFeed';
import CardA from './CardA.vue';
import ShellA from './ShellA.vue';

const props = defineProps<{ feedProps: MockFeedProps }>();

const feed = useMockupFeed(props.feedProps);
const {
    buckets,
    loaded,
    items,
    loadingMore,
    capOn,
    starredOnly,
    showWatched,
    unsubActive,
    unsubSelected,
} = feed;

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
</script>

<template>
    <ShellA>
        <div class="a-page">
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

            <header class="a-head">
                <h1 class="mk-ana">All videos</h1>
                <dl v-if="stats()" class="a-stats">
                    <div>
                        <dt>Channels</dt>
                        <dd>
                            <strong>{{ stats()!.channel_count }}</strong>
                            {{ stats()!.starred_count }} starred
                        </dd>
                    </div>
                    <div v-if="stats()!.most_watched.all_time">
                        <dt>Most watched</dt>
                        <dd>
                            <strong>{{
                                stats()!.most_watched.all_time!.name
                            }}</strong>
                            {{ stats()!.most_watched.all_time!.count }} watched
                        </dd>
                    </div>
                    <div v-if="stats()!.most_watched.last_30_days">
                        <dt>Last 30 days</dt>
                        <dd>
                            <strong>{{
                                stats()!.most_watched.last_30_days!.name
                            }}</strong>
                            {{
                                stats()!.most_watched.last_30_days!.count
                            }}
                            watched
                        </dd>
                    </div>
                    <div v-if="stats()!.most_watched.ratio">
                        <dt>Watch ratio</dt>
                        <dd>
                            <strong>{{
                                stats()!.most_watched.ratio!.name
                            }}</strong>
                            {{ stats()!.most_watched.ratio!.count }}% of videos
                        </dd>
                    </div>
                </dl>
                <div v-else class="a-stats" aria-hidden="true">
                    <div v-for="n in 4" :key="n" class="a-stat-skel mk-skel" />
                </div>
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
            >
                <h2 class="a-bucket-head">
                    {{ bucket.label }}
                    <span>{{ bucket.items.length }} videos</span>
                </h2>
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
                    {{
                        unsubSelected.size === 1 ? 'channel' : 'channels'
                    }}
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

/* Chip bar: YouTube's filter row, sticky under the masthead. */
.a-chipbar {
    position: sticky;
    top: 3.5rem;
    z-index: 20;
    display: flex;
    gap: 0.75rem;
    margin: 0 -1rem;
    padding: 0.75rem 1rem;
    overflow-x: auto;
    background: color-mix(in oklch, var(--mk-bg) 92%, transparent);
    backdrop-filter: blur(16px) saturate(1.4);
    scrollbar-width: none;
}

@media (min-width: 48rem) {
    .a-chipbar {
        margin: 0 -1.5rem;
        padding: 0.75rem 1.5rem;
    }
}

.a-chip {
    display: flex;
    flex: none;
    align-items: center;
    gap: 0.5rem;
    height: 2rem;
    padding: 0 0.875rem;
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
    align-items: flex-end;
    gap: 1rem 3rem;
    padding: 1.5rem 0 2rem;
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

.a-stats {
    display: flex;
    flex-wrap: wrap;
    gap: 0.75rem 2rem;
}

.a-stats > div {
    display: flex;
    flex-direction: column;
    gap: 0.125rem;
    min-width: 0;
}

.a-stats dt {
    color: var(--mk-ink-3);
    font-size: 0.75rem;
}

.a-stats dd {
    display: flex;
    align-items: baseline;
    gap: 0.375rem;
    color: var(--mk-ink-2);
    font-size: 0.8125rem;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
}

.a-stats strong {
    max-width: 12rem;
    overflow: hidden;
    text-overflow: ellipsis;
    color: var(--mk-ink);
    font-size: 0.9375rem;
    font-weight: 600;
}

.a-stat-skel {
    width: 8rem;
    height: 2.25rem;
    border-radius: 0.375rem;
}

.a-bucket + .a-bucket {
    margin-top: 3rem;
}

.a-bucket-head {
    position: sticky;
    top: 7rem;
    z-index: 10;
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

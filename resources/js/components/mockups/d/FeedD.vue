<script setup lang="ts">
import {
    EyeIcon,
    FunnelIcon,
    StarIcon,
    UserMinusIcon,
} from '@heroicons/vue/24/outline';
import { computed, ref } from 'vue';
import TickNumber from '../TickNumber.vue';
import { useInfiniteSentinel, useMockupFeed } from '../useMockupFeed';
import type { MockFeedProps } from '../useMockupFeed';
import CardD from './CardD.vue';
import ShellD from './ShellD.vue';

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

const sentinel = ref<HTMLElement | null>(null);
useInfiniteSentinel(sentinel, feed.loadMore);

const stats = computed(() => props.feedProps.stats);

const toggles = [
    { key: 'cap', label: 'Latest only', icon: FunnelIcon, on: capOn },
    { key: 'star', label: 'Starred', icon: StarIcon, on: starredOnly },
    { key: 'watched', label: 'Watched', icon: EyeIcon, on: showWatched },
];

const confirming = ref(false);
const removeSelected = () => {
    if (!confirming.value) {
        confirming.value = true;

        return;
    }

    feed.confirmUnsub();
    confirming.value = false;
};

const toggleUnsub = () => {
    feed.toggleUnsubMode();
    confirming.value = false;
};
</script>

<template>
    <ShellD>
        <div class="d-page">
            <header class="d-hero">
                <h1 class="mk-ana">All videos</h1>
                <dl class="d-stickers">
                    <div class="d-sticker">
                        <dt>Showing</dt>
                        <dd><TickNumber :value="visible.length" /></dd>
                    </div>
                    <div v-if="stats" class="d-sticker">
                        <dt>Channels</dt>
                        <dd><TickNumber :value="stats.channel_count" /></dd>
                    </div>
                    <div v-if="stats" class="d-sticker d-sticker-alt">
                        <dt>Starred</dt>
                        <dd><TickNumber :value="stats.starred_count" /></dd>
                    </div>
                    <div
                        v-if="stats?.most_watched.all_time"
                        class="d-sticker d-sticker-wide"
                    >
                        <dt>Most watched</dt>
                        <dd class="d-sticker-name">
                            {{ stats.most_watched.all_time.name }}
                        </dd>
                    </div>
                </dl>
            </header>

            <div class="d-toggles" role="toolbar" aria-label="Feed filters">
                <button
                    v-for="t in toggles"
                    :key="t.key"
                    type="button"
                    class="d-toggle"
                    :aria-pressed="t.on.value"
                    @click="t.on.value = !t.on.value"
                >
                    <component :is="t.icon" class="size-5" aria-hidden="true" />
                    {{ t.label }}
                </button>
                <button
                    type="button"
                    class="d-toggle d-toggle-danger"
                    :aria-pressed="unsubActive"
                    @click="toggleUnsub"
                >
                    <UserMinusIcon class="size-5" aria-hidden="true" />
                    Unsubscribe
                </button>
            </div>

            <div
                v-if="!loaded && items.length === 0"
                class="mk-grid"
                aria-label="Loading videos"
            >
                <div v-for="n in 8" :key="n" class="d-skel mk-skel" />
            </div>

            <div v-else-if="items.length === 0" class="d-empty">
                <h2>No videos. Zero. Nada.</h2>
                <p>Subscribe to some channels and they pile up here.</p>
            </div>

            <div v-else-if="buckets.length === 0" class="d-empty">
                <h2>Filtered to nothing</h2>
                <p>
                    Every loaded video is watched or from an unstarred channel.
                </p>
                <button
                    type="button"
                    class="d-toggle"
                    @click="
                        showWatched = true;
                        starredOnly = false;
                        capOn = false;
                    "
                >
                    Reset filters
                </button>
            </div>

            <section
                v-for="bucket in buckets"
                :key="bucket.id"
                class="d-bucket"
            >
                <div class="d-bucket-head">
                    <h2>{{ bucket.label }}</h2>
                    <span class="d-count">{{ bucket.items.length }}</span>
                </div>
                <TransitionGroup
                    tag="div"
                    name="d-card"
                    class="mk-grid mk-rise d-grid"
                >
                    <CardD
                        v-for="video in bucket.items"
                        :key="video.youtube_video_id"
                        :video="video"
                        :feed="feed"
                    />
                </TransitionGroup>
            </section>

            <div ref="sentinel" class="h-10" />
            <div v-if="loadingMore" class="d-loading" role="status">
                Loading more
            </div>
        </div>

        <Transition name="d-bar">
            <div
                v-if="unsubActive"
                class="d-unsub"
                role="region"
                aria-label="Unsubscribe selection"
            >
                <p>
                    <strong>{{ unsubSelected.size }}</strong> picked
                </p>
                <button
                    type="button"
                    class="d-toggle"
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
                    class="d-toggle d-toggle-go"
                    :disabled="unsubSelected.size === 0"
                    @click="removeSelected"
                >
                    {{ confirming ? 'Really unsubscribe' : 'Unsubscribe' }}
                </button>
                <button type="button" class="d-toggle" @click="toggleUnsub">
                    Done
                </button>
            </div>
        </Transition>
    </ShellD>
</template>

<style scoped>
.d-page {
    --d-b: 3px;
    max-width: 110rem;
    margin: 0 auto;
    padding: 1.25rem 1rem 8rem;
}

@media (min-width: 48rem) {
    .d-page {
        padding: 2rem 2rem 8rem;
    }
}

.d-hero {
    display: flex;
    flex-wrap: wrap;
    align-items: flex-end;
    justify-content: space-between;
    gap: 1.25rem;
    padding: 1.5rem;
    border: var(--d-b) solid var(--mk-line);
    background: var(--mk-block);
    color: var(--mk-block-ink);
    box-shadow: 8px 8px 0 var(--mk-shadow);
}

@media (min-width: 48rem) {
    .d-hero {
        padding: 2rem 2.25rem;
    }
}

.d-hero h1 {
    font-family: var(--mk-font-display);
    font-size: clamp(2.75rem, 7vw, 6rem);
    line-height: 1;
    letter-spacing: -0.02em;
    text-transform: uppercase;
    overflow-wrap: break-word;
    min-width: 0;
}

.d-stickers {
    display: flex;
    flex-wrap: wrap;
    gap: 0.75rem;
}

.d-sticker {
    display: flex;
    min-width: 6rem;
    flex-direction: column;
    padding: 0.5rem 0.875rem 0.625rem;
    border: var(--d-b) solid var(--mk-line);
    background: var(--mk-surface);
    color: var(--mk-ink);
    box-shadow: 4px 4px 0 var(--mk-shadow);
}

.d-sticker:nth-child(odd) {
    transform: rotate(-2deg);
}

.d-sticker:nth-child(even) {
    transform: rotate(1.5deg);
}

.d-sticker-alt {
    background: var(--mk-signal);
    color: var(--mk-signal-ink);
}

.d-sticker dt {
    font-size: 0.8125rem;
    font-weight: 700;
}

.d-sticker dd {
    font-family: var(--mk-font-display);
    font-size: 2rem;
    line-height: 1.05;
}

.d-sticker-wide dd.d-sticker-name {
    max-width: 14rem;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-size: 1.25rem;
    line-height: 1.6;
}

/* Toggles: big square keys that physically sink when pressed. */
.d-toggles {
    position: sticky;
    top: 4rem;
    z-index: 20;
    display: flex;
    gap: 0.875rem;
    margin: 2rem -1rem 0;
    padding: 0.875rem 1rem 1rem;
    overflow-x: auto;
    background: var(--mk-bg);
    scrollbar-width: none;
}

@media (min-width: 48rem) {
    .d-toggles {
        margin: 2rem -2rem 0;
        padding: 0.875rem 2rem 1rem;
    }
}

@media (min-width: 64rem) {
    .d-toggles {
        top: 0;
    }
}

.d-toggle {
    display: flex;
    flex: none;
    align-items: center;
    gap: 0.5rem;
    height: 2.75rem;
    padding: 0 1rem;
    border: var(--d-b) solid var(--mk-line);
    border-radius: var(--mk-r-control);
    background: var(--mk-surface);
    color: var(--mk-ink);
    font-weight: 800;
    white-space: nowrap;
    box-shadow: 4px 4px 0 var(--mk-shadow);
    transition:
        transform var(--mk-dur-micro) var(--mk-ease-out),
        box-shadow var(--mk-dur-micro) var(--mk-ease-out),
        background-color var(--mk-dur-micro) var(--mk-ease-out);
}

.d-toggle:hover {
    transform: translate(-2px, -2px);
    box-shadow: 6px 6px 0 var(--mk-shadow);
}

.d-toggle:active,
.d-toggle[aria-pressed='true'] {
    transform: translate(4px, 4px);
    box-shadow: 0 0 0 var(--mk-shadow);
}

.d-toggle[aria-pressed='true'] {
    background: var(--mk-block);
    color: var(--mk-block-ink);
}

.d-toggle-danger[aria-pressed='true'],
.d-toggle-go {
    background: var(--mk-signal);
    color: var(--mk-signal-ink);
}

.d-toggle:disabled {
    opacity: 0.45;
    cursor: not-allowed;
    transform: none;
}

.d-bucket {
    padding-top: 2.5rem;
}

.d-bucket-head {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    margin-bottom: 1.5rem;
    font-family: var(--mk-font-display);
    font-size: clamp(1.75rem, 3.5vw, 2.75rem);
    line-height: 1.05;
    text-transform: uppercase;
    overflow-wrap: break-word;
    min-width: 0;
}

.d-bucket-head h2 {
    overflow-wrap: break-word;
    min-width: 0;
    text-wrap: balance;
}

.d-hero h1 {
    text-wrap: balance;
}

.d-count {
    padding: 0.125rem 0.625rem;
    border: var(--d-b) solid var(--mk-line);
    background: var(--mk-signal);
    color: var(--mk-signal-ink);
    font-size: 1.25rem;
    font-variant-numeric: tabular-nums;
}

.d-grid {
    --mk-gap: 1.75rem;
    --mk-gap-y: 2rem;
}

.mk[data-density='compact'] .d-grid {
    --mk-gap: 1.125rem;
    --mk-gap-y: 1.25rem;
}

.mk[data-density='roomy'] .d-grid {
    --mk-gap: 2.5rem;
    --mk-gap-y: 3rem;
}

.d-skel {
    height: 18rem;
    border: var(--d-b) solid var(--mk-line);
}

.d-empty {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 1rem;
    padding: 4rem 0;
}

.d-empty h2 {
    font-family: var(--mk-font-display);
    font-size: 2.25rem;
    text-transform: uppercase;
}

.d-loading {
    font-family: var(--mk-font-display);
    font-size: 1.25rem;
}

.d-card-leave-active {
    transition:
        opacity var(--mk-dur-short) var(--mk-ease-in),
        transform var(--mk-dur-short) var(--mk-ease-in);
}

.d-card-leave-to {
    opacity: 0;
    transform: translateY(1rem) rotate(-3deg);
}

.d-card-move {
    transition: transform var(--mk-dur-long) var(--mk-ease-out);
}

.d-unsub {
    position: fixed;
    right: 1rem;
    bottom: 1rem;
    z-index: 60;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.75rem;
    padding: 0.75rem;
    border: var(--d-b) solid var(--mk-line);
    background: var(--mk-block);
    color: var(--mk-block-ink);
    box-shadow: 6px 6px 0 var(--mk-shadow);
}

.d-unsub p {
    padding: 0 0.5rem;
    font-family: var(--mk-font-display);
    font-size: 1.125rem;
}

.d-bar-enter-active,
.d-bar-leave-active {
    transition: transform var(--mk-dur-short) var(--mk-ease-out);
}

.d-bar-enter-from,
.d-bar-leave-to {
    transform: translateY(150%);
}
</style>

<style scoped>
/* Phone: the hero block shrinks to a head and one row of stickers so the
   first card starts inside the first screen. */
@media (max-width: 47.99rem) {
    .d-hero {
        gap: 0.875rem;
        padding: 1rem 1rem 1.25rem;
        box-shadow: 5px 5px 0 var(--mk-shadow);
    }

    .d-hero h1 {
        font-size: 2.5rem;
    }

    .d-stickers {
        flex-wrap: nowrap;
        gap: 0.5rem;
        width: 100%;
    }

    .d-sticker {
        min-width: 0;
        flex: 1;
        padding: 0.375rem 0.5rem 0.5rem;
    }

    .d-sticker dt {
        font-size: 0.75rem;
    }

    .d-sticker dd {
        font-size: 1.5rem;
    }

    .d-stickers > .d-sticker-wide {
        display: none;
    }

    .d-toggles {
        margin-top: 1.25rem;
    }

    .d-toggle {
        height: 2.75rem;
        padding: 0 0.75rem;
        font-size: 0.875rem;
    }

    .d-bucket {
        padding-top: 1.5rem;
    }
}
</style>

<style scoped>
/* Anaglyph: no colour flood. The hero's slab shadow splits into the red and
   blue channels of a pair of 3D glasses instead. */
.mk[data-color='anaglyph'] .d-hero {
    box-shadow:
        -7px 7px 0 var(--mk-ana-r),
        7px 7px 0 var(--mk-ana-b);
}
</style>

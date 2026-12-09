<script setup lang="ts">
import { computed, ref } from 'vue';
import MockThumb from '../MockThumb.vue';
import {
    hiResThumb,
    useInfiniteSentinel,
    useMockupFeed,
    videoUrl,
} from '../useMockupFeed';
import type { MockFeedProps, MockVideo } from '../useMockupFeed';
import CardC from './CardC.vue';
import ShellC from './ShellC.vue';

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

// The lead: the newest video not yet watched. It leaves the programme below.
const lead = computed<MockVideo | null>(
    () => visible.value.find((v) => v.user_state !== 'watched') ?? null,
);

const dayKey = (iso: string) => {
    const d = new Date(iso);

    return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
};

// Programme: each bucket broken into screening days.
const programme = computed(() =>
    buckets.value
        .map((bucket) => {
            const days = new Map<
                string,
                { key: string; date: Date; items: MockVideo[] }
            >();

            for (const v of bucket.items) {
                if (v === lead.value) {
                    continue;
                }

                const key = dayKey(v.published_at);

                if (!days.has(key)) {
                    days.set(key, {
                        key,
                        date: new Date(v.published_at),
                        items: [],
                    });
                }

                days.get(key)!.items.push(v);
            }

            // The day opens on its newest unseen title, so the featured frame
            // is never a greyed-out, already-watched one.
            for (const day of days.values()) {
                const idx = day.items.findIndex(
                    (v) => v.user_state !== 'watched',
                );

                if (idx > 0) {
                    day.items.unshift(...day.items.splice(idx, 1));
                }
            }

            return { ...bucket, days: [...days.values()] };
        })
        .filter((b) => b.days.length > 0),
);

const leadDate = computed(() =>
    lead.value
        ? new Date(lead.value.published_at).toLocaleString(undefined, {
              weekday: 'long',
              day: 'numeric',
              month: 'long',
              hour: '2-digit',
              minute: '2-digit',
          })
        : '',
);

const weekday = (d: Date) =>
    d.toLocaleDateString(undefined, { weekday: 'long' });
const monthShort = (d: Date) =>
    d.toLocaleDateString(undefined, { month: 'short' });

const filters = [
    { key: 'cap', label: 'Latest per channel', on: capOn },
    { key: 'star', label: 'Starred only', on: starredOnly },
    { key: 'watched', label: 'Include seen', on: showWatched },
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

const openLead = () => {
    if (lead.value) {
        feed.toggleWatched(lead.value);
    }
};
</script>

<template>
    <ShellC>
        <div class="c-page">
            <header class="c-head">
                <h1 class="mk-ana">All videos</h1>
                <p v-if="stats" class="c-standfirst">
                    {{ stats.channel_count }} channels,
                    {{ stats.starred_count }} of them starred.
                    <template v-if="stats.most_watched.all_time">
                        Most watched so far:
                        {{ stats.most_watched.all_time.name }}.
                    </template>
                </p>
                <p
                    v-else
                    class="c-standfirst c-standfirst-skel mk-skel"
                    aria-hidden="true"
                />
            </header>

            <!-- Loading: the lead frame and three programme rows. -->
            <div
                v-if="!loaded && items.length === 0"
                aria-label="Loading videos"
            >
                <div class="c-letterbox mk-skel" />
                <div class="c-skel-title mk-skel" />
            </div>

            <div v-else-if="items.length === 0" class="c-empty">
                <h2>The programme is empty</h2>
                <p>
                    Subscribe to channels and their uploads are screened here.
                </p>
            </div>

            <template v-else>
                <Transition name="c-lead" mode="out-in">
                    <section
                        v-if="lead"
                        :key="lead.youtube_video_id"
                        class="c-lead"
                        aria-label="Newest unseen"
                    >
                        <a
                            :href="videoUrl(lead)"
                            target="_blank"
                            rel="noopener"
                            class="c-letterbox mk-card"
                            :aria-label="lead.title"
                            @click="openLead"
                        >
                            <MockThumb
                                :key="lead.youtube_video_id"
                                :src="hiResThumb(lead)"
                                :fallback="lead.thumbnail_url"
                                alt=""
                                eager
                                class="c-lead-img"
                            />
                        </a>
                        <div class="c-lead-cap">
                            <h2 class="c-lead-title mk-ana">
                                {{ lead.title }}
                            </h2>
                            <div class="c-lead-side">
                                <p class="c-lead-meta">
                                    <strong>{{ lead.channel.name }}</strong>
                                    <time :datetime="lead.published_at">{{
                                        leadDate
                                    }}</time>
                                </p>
                                <div class="c-lead-acts">
                                    <a
                                        :href="videoUrl(lead)"
                                        target="_blank"
                                        rel="noopener"
                                        class="c-btn c-btn-go"
                                        @click="openLead"
                                    >
                                        Watch on YouTube
                                    </a>
                                    <button
                                        type="button"
                                        class="c-btn"
                                        @click="feed.toggleWatched(lead)"
                                    >
                                        Mark seen
                                    </button>
                                </div>
                            </div>
                        </div>
                    </section>
                </Transition>

                <div
                    class="c-filters"
                    role="toolbar"
                    aria-label="Programme filters"
                >
                    <button
                        v-for="f in filters"
                        :key="f.key"
                        type="button"
                        :aria-pressed="f.on.value"
                        @click="f.on.value = !f.on.value"
                    >
                        {{ f.label }}
                    </button>
                    <button
                        type="button"
                        class="c-filter-unsub"
                        :aria-pressed="unsubActive"
                        @click="toggleUnsub"
                    >
                        Unsubscribe
                    </button>
                </div>

                <div v-if="programme.length === 0" class="c-empty">
                    <h2>Nothing left to screen</h2>
                    <p>
                        Every loaded video is seen or from an unstarred channel.
                    </p>
                    <button
                        type="button"
                        class="c-btn"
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
                    v-for="bucket in programme"
                    :key="bucket.id"
                    class="c-bucket"
                >
                    <h2 class="c-bucket-head">{{ bucket.label }}</h2>
                    <div
                        v-for="day in bucket.days"
                        :key="day.key"
                        class="c-day"
                    >
                        <p class="c-date">
                            <span class="c-date-n">{{
                                day.date.getDate()
                            }}</span>
                            <span class="c-date-w">{{
                                weekday(day.date)
                            }}</span>
                            <span class="c-date-m">{{
                                monthShort(day.date)
                            }}</span>
                        </p>
                        <TransitionGroup
                            tag="div"
                            name="c-card"
                            class="c-grid mk-rise"
                        >
                            <CardC
                                v-for="(video, i) in day.items"
                                :key="video.youtube_video_id"
                                :video="video"
                                :feed="feed"
                                :featured="
                                    i === 0 &&
                                    day.items.length >= 3 &&
                                    video.user_state !== 'watched'
                                "
                            />
                        </TransitionGroup>
                    </div>
                </section>
            </template>

            <div ref="sentinel" class="h-10" />
            <p v-if="loadingMore" class="c-loading" role="status">
                Loading more of the programme
            </p>
        </div>

        <Transition name="c-bar">
            <div
                v-if="unsubActive"
                class="c-unsub"
                role="region"
                aria-label="Unsubscribe selection"
            >
                <p>
                    {{ unsubSelected.size }}
                    {{ unsubSelected.size === 1 ? 'channel' : 'channels' }}
                    selected
                </p>
                <button
                    type="button"
                    class="c-btn"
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
                    class="c-btn c-btn-go"
                    :disabled="unsubSelected.size === 0"
                    @click="removeSelected"
                >
                    {{ confirming ? 'Confirm unsubscribe' : 'Unsubscribe' }}
                </button>
                <button type="button" class="c-btn" @click="toggleUnsub">
                    Done
                </button>
            </div>
        </Transition>
    </ShellC>
</template>

<style scoped>
.c-page {
    max-width: 90rem;
    margin: 0 auto;
    padding: 0 1.25rem 8rem;
}

@media (min-width: 48rem) {
    .c-page {
        padding: 0 2.5rem 8rem;
    }
}

.c-head {
    display: grid;
    gap: 1rem;
    align-items: end;
    padding: 2rem 0 2rem;
}

@media (min-width: 64rem) {
    .c-head {
        grid-template-columns: minmax(0, 1fr) minmax(0, 26rem);
        padding: 2rem 0 1.75rem;
    }
}

.c-head h1 {
    font-family: var(--mk-font-display);
    font-size: clamp(2.75rem, 5.5vw, 5rem);
    font-weight: 500;
    line-height: 0.95;
    letter-spacing: -0.04em;
    overflow-wrap: break-word;
    min-width: 0;
}

.c-standfirst {
    max-width: 34ch;
    color: var(--mk-ink-2);
    font-family: var(--mk-font-display);
    font-size: 1.1875rem;
    line-height: 1.45;
}

.c-standfirst-skel {
    height: 3rem;
}

/* The lead: letterboxed at 2.39:1 inside black bars. */
.c-letterbox {
    position: relative;
    display: block;
    padding: clamp(0.75rem, 2vw, 1.75rem) 0;
    background: var(--mk-letterbox);
}

.c-lead-img {
    width: min(100%, calc(50dvh * 2.39));
    margin: 0 auto;
    aspect-ratio: 2.39 / 1;
    border-radius: 0;
}

.c-lead-cap {
    display: grid;
    gap: 1.25rem;
    padding: 1.5rem 0 0;
}

@media (min-width: 64rem) {
    .c-lead-cap {
        grid-template-columns: minmax(0, 1fr) minmax(0, 26rem);
        gap: 2.5rem;
    }
}

.c-lead-title {
    font-family: var(--mk-font-display);
    font-size: clamp(1.875rem, 3.6vw, 3.25rem);
    font-weight: 500;
    line-height: 1.05;
    letter-spacing: -0.025em;
    overflow-wrap: break-word;
    min-width: 0;
    text-wrap: balance;
}

.c-lead-side {
    display: flex;
    flex-direction: column;
    gap: 1rem;
}

.c-lead-meta {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
    color: var(--mk-ink-2);
}

.c-lead-meta strong {
    color: var(--mk-ink);
    font-size: 1.0625rem;
    font-weight: 600;
}

.c-lead-acts {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
}

.c-btn {
    display: inline-flex;
    align-items: center;
    height: 2.75rem;
    padding: 0 1.25rem;
    border: 1px solid var(--mk-line-strong);
    border-radius: 999px;
    font-size: 0.9375rem;
    font-weight: 500;
    white-space: nowrap;
    transition:
        background-color var(--mk-dur-micro) var(--mk-ease-out),
        color var(--mk-dur-micro) var(--mk-ease-out),
        border-color var(--mk-dur-micro) var(--mk-ease-out);
}

.c-btn:hover {
    border-color: var(--mk-ink);
}

.c-btn:active {
    transform: translateY(1px);
}

.c-btn:disabled {
    opacity: 0.4;
    cursor: not-allowed;
}

.c-btn-go {
    border-color: var(--mk-signal);
    background: var(--mk-signal);
    color: var(--mk-signal-ink);
}

.c-btn-go:hover {
    border-color: var(--mk-signal-deep);
    background: var(--mk-signal-deep);
}

/* Filters read as a line of text, pressed ones underlined. */
.c-filters {
    position: sticky;
    top: 4rem;
    z-index: 20;
    display: flex;
    gap: 1.5rem;
    margin-top: 4rem;
    padding: 1rem 0;
    overflow-x: auto;
    border-top: 1px solid var(--mk-line-strong);
    border-bottom: 1px solid var(--mk-line);
    background: var(--mk-bg);
    scrollbar-width: none;
}

@media (min-width: 48rem) {
    .c-filters {
        top: 4.5rem;
    }
}

.c-filters button {
    flex: none;
    min-height: 2rem;
    color: var(--mk-ink-3);
    font-size: 0.9375rem;
    white-space: nowrap;
    text-decoration-line: underline;
    text-decoration-color: transparent;
    text-decoration-thickness: 1px;
    text-underline-offset: 0.35em;
    transition:
        color var(--mk-dur-micro) var(--mk-ease-out),
        text-decoration-color var(--mk-dur-micro) var(--mk-ease-out);
}

.c-filters button:hover {
    color: var(--mk-ink);
}

.c-filters button[aria-pressed='true'] {
    color: var(--mk-ink);
    text-decoration-color: var(--mk-ink);
}

.c-filters .c-filter-unsub {
    margin-left: auto;
}

.c-filters .c-filter-unsub[aria-pressed='true'] {
    color: var(--mk-signal);
    text-decoration-color: var(--mk-signal);
}

.c-bucket {
    padding-top: 3.5rem;
}

.c-bucket-head {
    padding-bottom: 1.5rem;
    font-family: var(--mk-font-display);
    font-size: clamp(2rem, 4vw, 3rem);
    font-weight: 500;
    letter-spacing: -0.03em;
    overflow-wrap: break-word;
    min-width: 0;
}

/* One screening day: a date column and its films. */
.c-day {
    display: grid;
    gap: 1rem;
    padding: 1.5rem 0 2.5rem;
    border-top: 1px solid var(--mk-line);
}

@media (min-width: 48rem) {
    .c-day {
        grid-template-columns: 7rem minmax(0, 1fr);
        gap: 2rem;
    }
}

.c-date {
    display: flex;
    align-items: baseline;
    gap: 0.5rem;
}

@media (min-width: 48rem) {
    .c-date {
        position: sticky;
        top: 9rem;
        flex-direction: column;
        align-self: start;
        gap: 0.125rem;
    }
}

.c-date-n {
    font-family: var(--mk-font-display);
    font-size: 2.5rem;
    font-weight: 500;
    line-height: 1;
    font-variant-numeric: tabular-nums;
}

@media (min-width: 48rem) {
    .c-date-n {
        font-size: 3.5rem;
    }
}

.c-date-w {
    color: var(--mk-ink);
    font-size: 0.9375rem;
}

.c-date-m {
    color: var(--mk-ink-3);
    font-size: 0.875rem;
}

.c-grid {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: var(--mk-gap-y) var(--mk-gap);
}

@media (min-width: 40rem) {
    .c-grid {
        grid-template-columns: repeat(2, minmax(0, 1fr));
    }
}

@media (min-width: 80rem) {
    .c-grid {
        grid-template-columns: repeat(
            calc(var(--mk-cols-lg) + 1),
            minmax(0, 1fr)
        );
    }
}

.c-empty {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 0.75rem;
    padding: 4rem 0;
}

.c-empty h2 {
    font-family: var(--mk-font-display);
    font-size: 2rem;
}

.c-empty p {
    color: var(--mk-ink-2);
}

.c-skel-title {
    width: 60%;
    height: 3rem;
    margin-top: 1.5rem;
}

.c-loading {
    color: var(--mk-ink-3);
    font-family: var(--mk-font-display);
    font-style: italic;
}

.c-card-leave-active {
    transition: opacity var(--mk-dur-short) var(--mk-ease-in);
}

.c-card-leave-to {
    opacity: 0;
}

.c-card-move {
    transition: transform var(--mk-dur-long) var(--mk-ease-out);
}

.c-unsub {
    position: fixed;
    bottom: 1.25rem;
    left: 50%;
    z-index: 60;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: center;
    gap: 0.5rem;
    width: max-content;
    max-width: calc(100% - 2rem);
    padding: 0.5rem 0.5rem 0.5rem 1.25rem;
    border-radius: 999px;
    background: var(--mk-surface-2);
    transform: translateX(-50%);
}

.c-unsub p {
    margin-right: 0.5rem;
    font-family: var(--mk-font-display);
    font-size: 1.0625rem;
}

.c-bar-enter-active,
.c-bar-leave-active {
    transition:
        opacity var(--mk-dur-short) var(--mk-ease-out),
        transform var(--mk-dur-short) var(--mk-ease-out);
}

.c-bar-enter-from,
.c-bar-leave-to {
    opacity: 0;
    transform: translate(-50%, 1rem);
}
</style>

<style scoped>
/* Phone: the date becomes a sticky strip under the filter line, so a long
   day never loses which day it is. */
@media (max-width: 47.99rem) {
    .c-date {
        position: sticky;
        top: calc(4rem + 4.125rem);
        z-index: 10;
        margin: 0 -1.25rem;
        padding: 0.5rem 1.25rem;
        border-bottom: 1px solid var(--mk-line);
        background: var(--mk-bg);
    }

    .c-date-n {
        font-size: 1.75rem;
    }
}

.c-head h1,
.c-bucket-head {
    text-wrap: balance;
}
</style>

<style scoped>
/* Long YouTube titles cap at three lines so the caption keeps its place. */
.c-lead-title {
    display: -webkit-box;
    overflow: hidden;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 3;
}

/* Marking the lead seen: the frame dims out and the next title rises in. */
.c-lead-leave-active {
    transition:
        opacity var(--mk-dur-short) var(--mk-ease-in),
        transform var(--mk-dur-short) var(--mk-ease-in);
}

.c-lead-enter-active {
    transition:
        opacity var(--mk-dur-long) var(--mk-ease-out),
        transform var(--mk-dur-long) var(--mk-ease-out);
}

.c-lead-leave-to {
    opacity: 0;
    transform: scale(0.985);
}

.c-lead-enter-from {
    opacity: 0;
    transform: translateY(12px);
}
</style>

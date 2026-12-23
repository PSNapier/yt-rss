<script setup lang="ts">
import { computed, ref } from 'vue';
import TickNumber from '../TickNumber.vue';
import { useInfiniteSentinel, useMockupFeed } from '../useMockupFeed';
import type { MockFeedProps } from '../useMockupFeed';
import CardB from './CardB.vue';
import ShellB from './ShellB.vue';

const props = defineProps<{ feedProps: MockFeedProps }>();

const feed = useMockupFeed(props.feedProps);
const {
    buckets,
    loaded,
    items,
    visible,
    loadingMore,
    nextUrl,
    capOn,
    starredOnly,
    showWatched,
    unsubActive,
    unsubSelected,
} = feed;

const sentinel = ref<HTMLElement | null>(null);
useInfiniteSentinel(sentinel, feed.loadMore);

const stats = computed(() => props.feedProps.stats);
const watchedCount = computed(
    () => items.filter((v) => v.user_state === 'watched').length,
);

const switches = [
    { key: 'cap', label: 'latest per channel', on: capOn },
    { key: 'star', label: 'starred only', on: starredOnly },
    { key: 'watched', label: 'show watched', on: showWatched },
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

const mostWatched = computed(() => {
    const m = stats.value?.most_watched;

    if (!m) {
        return [];
    }

    return [
        { key: 'all', label: 'all time', entry: m.all_time, unit: 'watched' },
        {
            key: '30d',
            label: '30 days',
            entry: m.last_30_days,
            unit: 'watched',
        },
        { key: 'ratio', label: 'ratio', entry: m.ratio, unit: '%' },
    ].filter((row) => row.entry !== null);
});
</script>

<template>
    <ShellB>
        <template #drawer>
            <p class="b-drawer-filters-label">filters</p>
            <div class="b-drawer-filters">
                <button
                    v-for="sw in switches"
                    :key="sw.key"
                    type="button"
                    role="switch"
                    class="b-switch"
                    :aria-checked="sw.on.value"
                    @click="sw.on.value = !sw.on.value"
                >
                    <span class="b-switch-track" aria-hidden="true"
                        ><span
                    /></span>
                    {{ sw.label }}
                </button>
                <button
                    type="button"
                    role="switch"
                    class="b-switch b-switch-danger"
                    :aria-checked="unsubActive"
                    @click="toggleUnsub"
                >
                    <span class="b-switch-track" aria-hidden="true"
                        ><span
                    /></span>
                    unsubscribe mode
                </button>
            </div>
        </template>
        <div class="b-layout">
            <aside class="b-rail" aria-label="Feed telemetry">
                <div class="b-rail-head">
                    <h1 class="mk-ana">All videos</h1>
                    <p>/feed</p>
                </div>

                <dl class="b-readouts">
                    <div>
                        <dt>showing</dt>
                        <dd><TickNumber :value="visible.length" /></dd>
                    </div>
                    <div>
                        <dt>loaded</dt>
                        <dd><TickNumber :value="items.length" /></dd>
                    </div>
                    <div>
                        <dt>watched</dt>
                        <dd><TickNumber :value="watchedCount" /></dd>
                    </div>
                    <div>
                        <dt>channels</dt>
                        <dd v-if="stats">
                            <TickNumber :value="stats.channel_count" />
                        </dd>
                        <dd v-else class="b-skel mk-skel" />
                    </div>
                    <div>
                        <dt>starred</dt>
                        <dd v-if="stats">
                            <TickNumber :value="stats.starred_count" />
                        </dd>
                        <dd v-else class="b-skel mk-skel" />
                    </div>
                    <div>
                        <dt>cursor</dt>
                        <dd class="b-state" :data-live="nextUrl ? 'on' : 'off'">
                            {{
                                loadingMore
                                    ? 'fetching'
                                    : nextUrl
                                      ? 'open'
                                      : 'end'
                            }}
                        </dd>
                    </div>
                </dl>

                <fieldset class="b-switches">
                    <legend>filters</legend>
                    <button
                        v-for="sw in switches"
                        :key="sw.key"
                        type="button"
                        role="switch"
                        class="b-switch"
                        :aria-checked="sw.on.value"
                        @click="sw.on.value = !sw.on.value"
                    >
                        <span class="b-switch-track" aria-hidden="true"
                            ><span
                        /></span>
                        {{ sw.label }}
                    </button>
                    <button
                        type="button"
                        role="switch"
                        class="b-switch b-switch-danger"
                        :aria-checked="unsubActive"
                        @click="toggleUnsub"
                    >
                        <span class="b-switch-track" aria-hidden="true"
                            ><span
                        /></span>
                        unsubscribe mode
                    </button>
                </fieldset>

                <section v-if="mostWatched.length" class="b-most">
                    <h2>most watched</h2>
                    <dl>
                        <div v-for="row in mostWatched" :key="row.key">
                            <dt>{{ row.label }}</dt>
                            <dd v-if="row.entry">
                                <span class="b-most-name">{{
                                    row.entry.name
                                }}</span>
                                <span class="b-most-val"
                                    >{{ row.entry.count
                                    }}{{ row.unit === '%' ? '%' : '' }}</span
                                >
                            </dd>
                            <dd v-else class="b-most-none">no data</dd>
                        </div>
                    </dl>
                </section>
            </aside>

            <div class="b-feed">
                <div
                    v-if="!loaded && items.length === 0"
                    class="b-matrix mk-grid"
                    aria-label="Loading videos"
                >
                    <div v-for="n in 10" :key="n" class="b-skel-cell">
                        <div class="b-skel-thumb mk-skel" />
                        <div class="b-skel-line mk-skel" />
                        <div class="b-skel-line b-skel-short mk-skel" />
                    </div>
                </div>

                <div v-else-if="items.length === 0" class="b-empty">
                    <h2>No signal</h2>
                    <p>
                        No videos yet. Subscribe to channels and their uploads
                        land here.
                    </p>
                </div>

                <div v-else-if="buckets.length === 0" class="b-empty">
                    <h2>Filters return zero</h2>
                    <p>
                        Every loaded video is watched or from an unstarred
                        channel.
                    </p>
                    <button
                        type="button"
                        class="b-btn"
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
                    class="b-bucket"
                >
                    <div class="b-bucket-head">
                        <h2>{{ bucket.label }}</h2>
                        <span class="b-rule" aria-hidden="true" />
                        <span class="b-bucket-n"
                            >{{ bucket.items.length }} videos</span
                        >
                    </div>
                    <TransitionGroup
                        tag="div"
                        name="b-cell"
                        class="b-matrix mk-grid mk-rise"
                    >
                        <CardB
                            v-for="video in bucket.items"
                            :key="video.youtube_video_id"
                            :video="video"
                            :feed="feed"
                        />
                    </TransitionGroup>
                </section>

                <div ref="sentinel" class="h-10" />
                <div v-if="loadingMore" class="b-loading" role="status">
                    <span class="b-loading-bar" aria-hidden="true" />
                    fetching next page
                </div>
            </div>
        </div>

        <Transition name="b-dock">
            <div
                v-if="unsubActive"
                class="b-dock"
                role="region"
                aria-label="Unsubscribe selection"
            >
                <p>
                    <strong>{{ unsubSelected.size }}</strong> selected
                </p>
                <button
                    type="button"
                    class="b-btn"
                    :disabled="unsubSelected.size === 0"
                    @click="
                        unsubSelected.clear();
                        confirming = false;
                    "
                >
                    clear
                </button>
                <button
                    type="button"
                    class="b-btn b-btn-go"
                    :disabled="unsubSelected.size === 0"
                    @click="removeSelected"
                >
                    {{ confirming ? 'confirm unsubscribe' : 'unsubscribe' }}
                </button>
                <button type="button" class="b-btn" @click="toggleUnsub">
                    done
                </button>
            </div>
        </Transition>
    </ShellB>
</template>

<style scoped>
.b-layout {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    max-width: 120rem;
    margin: 0 auto;
}

@media (min-width: 64rem) {
    .b-layout {
        grid-template-columns: 17rem minmax(0, 1fr);
    }
}

/* Telemetry rail */
.b-rail {
    display: flex;
    flex-direction: column;
    border-bottom: 1px solid var(--mk-line);
}

@media (min-width: 64rem) {
    .b-rail {
        position: sticky;
        top: 5.5rem;
        align-self: start;
        max-height: calc(100dvh - 5.5rem);
        overflow-y: auto;
        border-right: 1px solid var(--mk-line);
        border-bottom: 0;
        scrollbar-width: thin;
        scrollbar-color: var(--mk-line-strong) transparent;
    }
}

.b-rail-head {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 1rem;
    padding: 1.25rem 1rem 1rem;
    border-bottom: 1px solid var(--mk-line);
}

.b-bucket-head h2 {
    font-size: inherit;
    font-weight: inherit;
    overflow-wrap: break-word;
    min-width: 0;
    text-wrap: balance;
}

.b-rail-head h1 {
    text-wrap: balance;
    font-family: var(--mk-font-display);
    font-size: 1.5rem;
    font-weight: 600;
    letter-spacing: -0.02em;
    overflow-wrap: break-word;
    min-width: 0;
}

.b-rail-head p {
    color: var(--mk-signal);
    font-family: var(--mk-font-mono);
    font-size: 0.75rem;
}

.b-readouts {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    border-bottom: 1px solid var(--mk-line);
}

.b-readouts > div {
    display: flex;
    flex-direction: column;
    gap: 0.125rem;
    padding: 0.75rem 1rem;
    border-right: 1px solid var(--mk-line);
    border-bottom: 1px solid var(--mk-line);
}

.b-readouts > div:nth-child(3n) {
    border-right: 0;
}

.b-readouts > div:nth-last-child(-n + 3) {
    border-bottom: 0;
}

.b-readouts dt {
    color: var(--mk-ink-3);
    font-family: var(--mk-font-mono);
    font-size: 0.6875rem;
}

.b-readouts dd {
    font-family: var(--mk-font-mono);
    font-size: 1.375rem;
    font-weight: 500;
    line-height: 1.2;
    font-variant-numeric: tabular-nums;
}

.b-readouts .b-state {
    font-size: 0.875rem;
    line-height: 1.9;
}

.b-state[data-live='on'] {
    color: var(--mk-signal-2);
}

.b-skel {
    width: 2.5rem;
    height: 1.5rem;
}

.b-switches {
    display: flex;
    flex-direction: column;
    padding: 0.75rem 0 0.5rem;
    border-bottom: 1px solid var(--mk-line);
}

.b-switches legend,
.b-most h2 {
    padding: 0 1rem 0.25rem;
    color: var(--mk-ink-3);
    font-family: var(--mk-font-mono);
    font-size: 0.6875rem;
    font-weight: 400;
}

.b-switches legend {
    float: left;
    width: 100%;
}

.b-switch {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    min-height: 2.25rem;
    padding: 0 1rem;
    font-family: var(--mk-font-mono);
    font-size: 0.8125rem;
    text-align: left;
    transition: background-color var(--mk-dur-micro) var(--mk-ease-out);
}

.b-switch:hover {
    background: var(--mk-surface);
}

.b-switch-track {
    position: relative;
    flex: none;
    width: 1.75rem;
    height: 1rem;
    border: 1px solid var(--mk-line-strong);
}

.b-switch-track span {
    position: absolute;
    top: 2px;
    left: 2px;
    width: 0.625rem;
    height: 0.625rem;
    background: var(--mk-ink-3);
    transition:
        transform var(--mk-dur-short) var(--mk-ease-out),
        background-color var(--mk-dur-short) var(--mk-ease-out);
}

.b-switch[aria-checked='true'] .b-switch-track {
    border-color: var(--mk-signal-2);
}

.b-switch[aria-checked='true'] .b-switch-track span {
    background: var(--mk-signal-2);
    transform: translateX(0.75rem);
}

.b-switch-danger[aria-checked='true'] .b-switch-track {
    border-color: var(--mk-signal);
}

.b-switch-danger[aria-checked='true'] .b-switch-track span {
    background: var(--mk-signal);
}

.b-most {
    padding: 0.75rem 0 1rem;
}

.b-most dl > div {
    display: grid;
    grid-template-columns: 4.5rem minmax(0, 1fr);
    gap: 0.5rem;
    padding: 0.375rem 1rem;
}

.b-most dt {
    color: var(--mk-ink-3);
    font-family: var(--mk-font-mono);
    font-size: 0.75rem;
}

.b-most dd {
    display: flex;
    min-width: 0;
    justify-content: space-between;
    gap: 0.5rem;
    font-size: 0.8125rem;
}

.b-most-name {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.b-most-val {
    color: var(--mk-signal-2);
    font-family: var(--mk-font-mono);
    font-variant-numeric: tabular-nums;
}

.b-most-none {
    color: var(--mk-ink-3);
}

/* Feed matrix: cells share hairlines, like a contact sheet. */
.b-feed {
    min-width: 0;
    padding-bottom: 6rem;
}

.b-bucket-head {
    position: sticky;
    top: 5.5rem;
    z-index: 10;
    display: flex;
    align-items: center;
    gap: 0.75rem;
    padding: 0.625rem 1rem;
    border-bottom: 1px solid var(--mk-line);
    background: var(--mk-bg);
    font-family: var(--mk-font-mono);
    font-size: 0.8125rem;
    font-weight: 500;
}

.b-rule {
    height: 1px;
    flex: 1;
    background: var(--mk-line);
}

.b-bucket-n {
    color: var(--mk-signal-2);
    font-variant-numeric: tabular-nums;
}

.b-matrix {
    gap: 1px;
    border-bottom: 1px solid var(--mk-line);
    background: var(--mk-line);
}

.b-skel-cell {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    padding: var(--mk-gap);
    background: var(--mk-bg);
}

.b-skel-thumb {
    aspect-ratio: 16 / 9;
}

.b-skel-line {
    height: 0.75rem;
}

.b-skel-short {
    width: 55%;
}

.b-empty {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 0.75rem;
    padding: 4rem 1.5rem;
}

.b-empty h2 {
    font-family: var(--mk-font-mono);
    font-size: 1.125rem;
}

.b-empty p {
    max-width: 40ch;
    color: var(--mk-ink-2);
}

.b-loading {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    padding: 1rem;
    color: var(--mk-ink-3);
    font-family: var(--mk-font-mono);
    font-size: 0.75rem;
}

.b-loading-bar {
    position: relative;
    width: 6rem;
    height: 2px;
    overflow: hidden;
    background: var(--mk-line);
}

.b-loading-bar::after {
    content: '';
    position: absolute;
    inset: 0;
    background: var(--mk-signal-2);
    transform: translateX(-100%);
    animation: mk-shimmer 0.9s var(--mk-ease-out) infinite;
}

.b-cell-leave-active {
    transition: opacity var(--mk-dur-short) var(--mk-ease-in);
}

.b-cell-leave-to {
    opacity: 0;
}

.b-cell-move {
    transition: transform var(--mk-dur-long) var(--mk-ease-out);
}

.b-btn {
    height: 2.25rem;
    padding: 0 0.875rem;
    border: 1px solid var(--mk-line-strong);
    font-family: var(--mk-font-mono);
    font-size: 0.8125rem;
    white-space: nowrap;
    transition: background-color var(--mk-dur-micro) var(--mk-ease-out);
}

.b-btn:hover {
    background: var(--mk-surface-2);
}

.b-btn:active {
    transform: translateY(1px);
}

.b-btn:disabled {
    opacity: 0.4;
    cursor: not-allowed;
}

.b-btn-go {
    border-color: var(--mk-signal);
    background: var(--mk-signal);
    color: var(--mk-signal-ink);
}

.b-btn-go:hover {
    background: var(--mk-signal-deep);
}

.b-dock {
    position: fixed;
    right: 0;
    bottom: 0;
    left: 0;
    z-index: 60;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: flex-end;
    gap: 0.5rem;
    padding: 0.75rem 1rem;
    border-top: 1px solid var(--mk-signal);
    background: var(--mk-bg);
}

.b-dock p {
    margin-right: 0.5rem;
    font-family: var(--mk-font-mono);
    font-size: 0.8125rem;
}

.b-dock strong {
    color: var(--mk-signal);
}

.b-dock-enter-active,
.b-dock-leave-active {
    transition: transform var(--mk-dur-short) var(--mk-ease-out);
}

.b-dock-enter-from,
.b-dock-leave-to {
    transform: translateY(100%);
}
</style>

<style scoped>
/* Phone: the rail condenses to one readout row and a 2 x 2 switch block so
   the first video sits on the first screen. Most-watched stays desktop-only. */
@media (max-width: 63.99rem) {
    .b-rail-head {
        padding: 0.875rem 1rem 0.75rem;
    }

    .b-readouts {
        display: flex;
        overflow-x: auto;
        scrollbar-width: none;
    }

    .b-readouts > div {
        flex: none;
        padding: 0.5rem 0.875rem;
        border-bottom: 0;
    }

    .b-readouts > div:nth-child(3n) {
        border-right: 1px solid var(--mk-line);
    }

    .b-readouts dd {
        font-size: 1rem;
    }

    .b-readouts .b-state {
        font-size: 0.8125rem;
        line-height: 1.5;
    }

    .b-switches {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        padding: 0;
    }

    .b-switches legend {
        display: none;
    }

    .b-switch {
        min-height: 2.75rem;
        gap: 0.5rem;
        padding: 0 0.75rem;
        border-top: 1px solid var(--mk-line);
        font-size: 0.75rem;
    }

    .b-switch:nth-of-type(odd) {
        border-right: 1px solid var(--mk-line);
    }

    .b-most {
        display: none;
    }
}
</style>

<style scoped>
.b-drawer-filters-label {
    padding: 1rem 1rem 0.375rem;
    color: var(--mk-ink-3);
    font-family: var(--mk-font-mono);
    font-size: 0.75rem;
}

.b-drawer-filters {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    border-top: 1px solid var(--mk-line);
}

.b-drawer-filters .b-switch {
    min-height: 2.75rem;
    gap: 0.5rem;
    padding: 0 0.75rem;
    border-bottom: 1px solid var(--mk-line);
    font-size: 0.75rem;
}

.b-drawer-filters .b-switch:nth-child(odd) {
    border-right: 1px solid var(--mk-line);
}
</style>

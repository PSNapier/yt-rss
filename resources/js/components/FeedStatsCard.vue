<script setup lang="ts">
import {
    ChartPieIcon,
    ChevronDownIcon,
    FireIcon,
    RectangleStackIcon,
    TrophyIcon,
} from '@heroicons/vue/24/outline';
import { computed, onMounted, ref } from 'vue';
import WatchDays from '@/components/WatchDays.vue';

export interface MostWatched {
    channel_id: string;
    name: string;
    count: number;
}

export interface FeedStats {
    channel_count: number;
    starred_count: number;
    most_watched: {
        all_time: MostWatched | null;
        last_30_days: MostWatched | null;
        ratio: MostWatched | null;
    };
    /** ISO timestamps, oldest first, for the last 53 weeks. */
    watch_times: string[];
}

const props = defineProps<{
    /** Undefined while the deferred prop is still loading. */
    stats?: FeedStats | null;
}>();

const tiles = computed(() => {
    const most = props.stats?.most_watched;

    return [
        {
            key: 'all_time',
            label: 'Most watched',
            icon: TrophyIcon,
            entry: most?.all_time,
            figure: `${most?.all_time?.count} watched`,
        },
        {
            key: 'last_30_days',
            label: 'Last 30 days',
            icon: FireIcon,
            entry: most?.last_30_days,
            figure: `${most?.last_30_days?.count} watched`,
        },
        {
            key: 'ratio',
            label: 'Highest ratio',
            icon: ChartPieIcon,
            entry: most?.ratio,
            figure: `${most?.ratio?.count}% of videos`,
        },
    ];
});

// Closed until the stored choice is read, so server and client markup match.
const STORAGE_KEY = 'feed-watch-days-open';
const open = ref(false);

onMounted(() => {
    open.value = localStorage.getItem(STORAGE_KEY) === 'true';
});

const toggle = () => {
    open.value = !open.value;
    localStorage.setItem(STORAGE_KEY, String(open.value));
};
</script>

<template>
    <section
        class="stats"
        aria-labelledby="feed-stats-title"
        data-testid="feed-stats-card"
    >
        <div class="stats-head">
            <h2 id="feed-stats-title">Your watching</h2>
            <button
                type="button"
                class="stats-toggle"
                :aria-expanded="open"
                aria-controls="feed-watch-days"
                @click="toggle"
            >
                Watch days
                <ChevronDownIcon class="size-4" aria-hidden="true" />
            </button>
        </div>

        <dl class="stats-tiles">
            <div
                v-for="tile in tiles"
                :key="tile.key"
                class="stats-tile"
                :data-tile="tile.key"
            >
                <component
                    :is="tile.icon"
                    class="stats-icon"
                    aria-hidden="true"
                />
                <div class="stats-text">
                    <dt>{{ tile.label }}</dt>
                    <dd v-if="!stats" class="feed-skeleton stats-loading">
                        <span class="sr-only">Loading</span>
                    </dd>
                    <dd v-else-if="!tile.entry" class="stats-none">
                        No watches yet
                    </dd>
                    <template v-else>
                        <dd class="stats-name" :title="tile.entry.name">
                            {{ tile.entry.name }}
                        </dd>
                        <dd class="stats-figure">{{ tile.figure }}</dd>
                    </template>
                </div>
            </div>

            <div class="stats-tile" data-tile="channels">
                <RectangleStackIcon class="stats-icon" aria-hidden="true" />
                <div class="stats-text">
                    <dt>Channels</dt>
                    <dd v-if="!stats" class="feed-skeleton stats-loading">
                        <span class="sr-only">Loading</span>
                    </dd>
                    <template v-else>
                        <dd class="stats-name">{{ stats.channel_count }}</dd>
                        <dd class="stats-figure">
                            {{ stats.starred_count }} starred
                        </dd>
                    </template>
                </div>
            </div>
        </dl>

        <div id="feed-watch-days" class="stats-days">
            <WatchDays v-if="open" :times="stats?.watch_times" />
        </div>
    </section>
</template>

<style scoped>
.stats {
    padding: 1rem 0 2.5rem;
}

.stats-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 0.5rem;
}

.stats-head h2 {
    font-size: 1.25rem;
    font-weight: 650;
    letter-spacing: -0.02em;
}

.stats-toggle {
    display: flex;
    align-items: center;
    gap: 0.375rem;
    height: 2.5rem;
    padding: 0 0.75rem 0 1rem;
    border-radius: var(--radius);
    color: var(--muted-foreground);
    font-size: 0.875rem;
    font-weight: 550;
    white-space: nowrap;
    transition: background-color var(--duration-micro) var(--ease-enter);
}

.stats-toggle:hover {
    background: var(--muted);
}

.stats-toggle:active {
    background: var(--border-strong);
}

.stats-toggle:focus-visible {
    outline: 2px solid var(--ring);
    outline-offset: 2px;
}

.stats-toggle svg {
    transition: transform var(--duration-short) var(--ease-enter);
}

.stats-toggle[aria-expanded='true'] svg {
    transform: rotate(180deg);
}

.stats-tiles {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 0.75rem;
}

.stats-tile {
    display: flex;
    min-width: 0;
    align-items: center;
    gap: 0.875rem;
    padding: 1rem 1.125rem;
    border-radius: var(--radius-card);
    background: var(--card);
}

.stats-icon {
    width: 2.25rem;
    height: 2.25rem;
    flex: none;
    color: var(--subtle-foreground);
}

[data-tile='all_time'] .stats-icon {
    color: var(--star);
}

[data-tile='last_30_days'] .stats-icon {
    color: var(--cherry);
}

.stats-text {
    min-width: 0;
    flex: 1;
}

.stats-text dt,
.stats-figure {
    color: var(--muted-foreground);
    font-size: 0.8125rem;
    font-variant-numeric: tabular-nums;
}

.stats-name {
    overflow: hidden;
    font-size: 1.0625rem;
    font-weight: 650;
    font-variant-numeric: tabular-nums;
    letter-spacing: -0.01em;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.stats-none {
    color: var(--muted-foreground);
    font-size: 0.875rem;
}

.stats-loading {
    height: 2.625rem;
    margin-top: 0.25rem;
    border-radius: var(--radius);
}

.stats-days > * {
    margin-top: 0.75rem;
}

@media (min-width: 64rem) {
    .stats-tiles {
        grid-template-columns: repeat(4, minmax(0, 1fr));
    }
}

@media (max-width: 47.99rem) {
    .stats-tile {
        align-items: flex-start;
        gap: 0.625rem;
        padding: 0.875rem 0.75rem;
    }

    .stats-icon {
        width: 1.5rem;
        height: 1.5rem;
    }
}

@media (prefers-reduced-motion: reduce) {
    .stats-toggle svg {
        transition: none;
    }
}
</style>

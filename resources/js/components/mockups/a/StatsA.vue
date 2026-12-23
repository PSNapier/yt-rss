<script setup lang="ts">
import {
    ChevronDownIcon,
    FireIcon,
    TrophyIcon,
} from '@heroicons/vue/24/outline';
import { FireIcon as FireSolid } from '@heroicons/vue/24/solid';
import { computed, ref, watch } from 'vue';
import TickNumber from '../TickNumber.vue';
import type { WatchStats } from '../useWatchStats';
import type { FeedStats } from '@/components/FeedStatsCard.vue';

const props = defineProps<{
    stats: WatchStats;
    feedStats?: FeedStats;
    mode: 'board' | 'strip';
}>();

const s = props.stats;
// Phones start on the strip: the full board is a screen and a half tall.
const wide = () =>
    typeof window !== 'undefined' &&
    window.matchMedia('(min-width: 64rem)').matches;
const open = ref(props.mode === 'board' && wide());
watch(
    () => props.mode,
    (m) => (open.value = m === 'board' && wide()),
);

// Milestone ring: circumference of r=26 is about 163.4.
const RING = 2 * Math.PI * 26;
const ringDash = computed(
    () =>
        `${(s.milestone.value.progress * RING).toFixed(1)} ${RING.toFixed(1)}`,
);

const topMax = computed(() => s.topChannels.value[0]?.count ?? 1);
const groupMax = computed(() => s.groupSplit.value[0]?.count ?? 1);

const dayFmt = new Intl.DateTimeFormat(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
});
const monthFmt = new Intl.DateTimeFormat(undefined, { month: 'short' });

// Month labels above the heatmap: shown on the first week of each month.
const monthMarks = computed(() =>
    s.heatmap.value.map((col, i) => {
        const first = col[0].date;
        const prev = s.heatmap.value[i - 1]?.[0].date;

        return !prev || prev.getMonth() !== first.getMonth()
            ? monthFmt.format(first)
            : '';
    }),
);

const loyal = computed(() => props.feedStats?.most_watched.ratio ?? null);

// Celebrations: a milestone or a streak day earned in this session.
const toast = ref<string | null>(null);
let toastTimer: number | undefined;
const celebrate = (text: string) => {
    toast.value = text;
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => (toast.value = null), 2600);
};

watch(
    () => s.milestone.value.reached,
    (now, before) => {
        if (s.loaded.value && before !== undefined && now > before) {
            celebrate(`Milestone: ${now} watched`);
        }
    },
);

watch(
    () => s.streakLive.value,
    (live, was) => {
        if (s.loaded.value && live && was === false) {
            celebrate(
                s.streak.value > 1
                    ? `Streak extended: ${s.streak.value} days`
                    : 'Streak started',
            );
        }
    },
);
</script>

<template>
    <section
        class="a-stats"
        aria-labelledby="a-stats-title"
        :data-open="open || undefined"
    >
        <div class="a-stats-head">
            <h2 id="a-stats-title">Your watching</h2>
            <button
                type="button"
                class="a-stats-toggle"
                :aria-expanded="open"
                aria-controls="a-stats-board"
                @click="open = !open"
            >
                {{ open ? 'Fewer stats' : 'All stats' }}
                <ChevronDownIcon class="size-4" aria-hidden="true" />
            </button>
        </div>

        <!-- Strip: always shown. The four numbers that move most. -->
        <div class="a-strip">
            <div
                class="a-tile a-streak"
                :data-live="s.streakLive.value || undefined"
            >
                <component
                    :is="s.streakLive.value ? FireSolid : FireIcon"
                    class="a-flame"
                    aria-hidden="true"
                />
                <div>
                    <p class="a-big">
                        <TickNumber :value="s.streak.value" />
                        <span>{{ s.streak.value === 1 ? 'day' : 'days' }}</span>
                    </p>
                    <p class="a-cap">
                        {{
                            s.bestStreak.value
                                ? `Streak, best ${s.bestStreak.value}`
                                : 'Streak'
                        }}
                    </p>
                </div>
            </div>

            <dl class="a-tile a-counts">
                <div>
                    <dt>Today</dt>
                    <dd><TickNumber :value="s.today.value" /></dd>
                </div>
                <div>
                    <dt>This week</dt>
                    <dd><TickNumber :value="s.thisWeek.value" /></dd>
                </div>
                <div>
                    <dt>This month</dt>
                    <dd><TickNumber :value="s.thisMonth.value" /></dd>
                </div>
                <div>
                    <dt>All time</dt>
                    <dd><TickNumber :value="s.total.value" /></dd>
                </div>
            </dl>

            <div class="a-tile a-milestone">
                <svg viewBox="0 0 64 64" class="a-ring" aria-hidden="true">
                    <circle cx="32" cy="32" r="26" class="a-ring-track" />
                    <circle
                        cx="32"
                        cy="32"
                        r="26"
                        class="a-ring-fill"
                        :stroke-dasharray="ringDash"
                    />
                </svg>
                <div>
                    <p class="a-big">
                        <TickNumber :value="s.total.value" />
                        <span v-if="s.milestone.value.next"
                            >/ {{ s.milestone.value.next }}</span
                        >
                    </p>
                    <p class="a-cap">Next milestone</p>
                </div>
            </div>

            <div v-if="s.topChannels.value[0]" class="a-tile a-champ">
                <TrophyIcon class="a-trophy" aria-hidden="true" />
                <div class="min-w-0">
                    <p class="a-champ-name">
                        {{ s.topChannels.value[0].name }}
                    </p>
                    <p class="a-cap">
                        Most watched, {{ s.topChannels.value[0].count }} videos
                    </p>
                </div>
            </div>
        </div>

        <!-- Board: the full breakdown. -->
        <div v-show="open" id="a-stats-board" class="a-board">
            <figure class="a-tile a-heat">
                <figcaption class="a-tile-head">
                    <span>Watch days</span>
                    <span class="a-cap"
                        >{{ s.activeDays.value }} active days</span
                    >
                </figcaption>
                <div class="a-heat-scroll">
                    <div class="a-heat-months" aria-hidden="true">
                        <span v-for="(m, i) in monthMarks" :key="i">{{
                            m
                        }}</span>
                    </div>
                    <div
                        class="a-heat-grid"
                        role="img"
                        :aria-label="`${s.total.value} videos watched across ${s.activeDays.value} days`"
                    >
                        <div
                            v-for="(col, i) in s.heatmap.value"
                            :key="i"
                            class="a-heat-col"
                        >
                            <span
                                v-for="cell in col"
                                :key="cell.key"
                                class="a-cell"
                                :data-level="cell.level"
                                :data-future="cell.future || undefined"
                                :data-today="cell.today || undefined"
                                :title="`${dayFmt.format(cell.date)}: ${cell.count} watched`"
                            />
                        </div>
                    </div>
                </div>
                <div class="a-heat-key" aria-hidden="true">
                    Less
                    <span
                        v-for="l in 5"
                        :key="l"
                        class="a-cell"
                        :data-level="l - 1"
                    />
                    More
                </div>
            </figure>

            <section class="a-tile a-board-list">
                <h3 class="a-tile-head">Top channels</h3>
                <ol class="a-rank">
                    <li
                        v-for="(c, i) in s.topChannels.value"
                        :key="c.id"
                        :data-first="i === 0 || undefined"
                    >
                        <span class="a-rank-n">{{ i + 1 }}</span>
                        <span class="a-rank-name">{{ c.name }}</span>
                        <meter
                            class="a-meter"
                            min="0"
                            :max="topMax"
                            :value="c.count"
                        />
                        <span class="a-rank-count">{{ c.count }}</span>
                    </li>
                </ol>
                <p v-if="s.topChannels.value.length === 0" class="a-cap">
                    Mark a video watched to start the board.
                </p>
            </section>

            <section class="a-tile a-board-list">
                <h3 class="a-tile-head">By group</h3>
                <ul class="a-rank">
                    <li v-for="g in s.groupSplit.value" :key="g.id">
                        <span class="a-rank-name">{{ g.name }}</span>
                        <meter
                            class="a-meter"
                            min="0"
                            :max="groupMax"
                            :value="g.count"
                        />
                        <span class="a-rank-count">{{ g.count }}</span>
                    </li>
                </ul>
            </section>

            <section class="a-tile a-facts">
                <h3 class="a-tile-head">Highlights</h3>
                <dl>
                    <div v-if="s.topRecent.value">
                        <dt>Last 30 days</dt>
                        <dd>{{ s.topRecent.value.name }}</dd>
                    </div>
                    <div v-if="loyal">
                        <dt>Most loyal</dt>
                        <dd>{{ loyal.name }}, {{ loyal.count }}% of uploads</dd>
                    </div>
                    <div v-if="s.peakDay.value">
                        <dt>Your watch day</dt>
                        <dd>{{ s.peakDay.value }}</dd>
                    </div>
                    <div>
                        <dt>Channels watched</dt>
                        <dd>
                            {{ s.channelsWatched.value }}
                            <template v-if="feedStats">
                                of {{ feedStats.channel_count }}</template
                            >
                        </dd>
                    </div>
                </dl>
                <ul class="a-badges" aria-label="Badges">
                    <li
                        v-for="b in s.badges.value"
                        :key="b.key"
                        :data-earned="b.earned || undefined"
                    >
                        {{ b.label }}
                        <span class="sr-only">{{
                            b.earned ? ', earned' : ', not yet'
                        }}</span>
                    </li>
                </ul>
            </section>
        </div>

        <Transition name="a-toast">
            <p v-if="toast" class="a-toast" role="status">
                <FireSolid class="size-5" aria-hidden="true" />
                {{ toast }}
            </p>
        </Transition>
    </section>
</template>

<style scoped>
.a-stats {
    margin-bottom: 2.5rem;
}

.a-stats-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 0.75rem;
}

.a-stats-head h2 {
    font-family: var(--mk-font-display);
    font-size: 1.25rem;
    font-weight: 650;
    letter-spacing: -0.02em;
}

.a-stats-toggle {
    display: flex;
    align-items: center;
    gap: 0.375rem;
    height: 2.5rem;
    padding: 0 1rem;
    border-radius: var(--mk-r-control);
    color: var(--mk-ink-2);
    font-size: 0.875rem;
    font-weight: 550;
    transition: background-color var(--mk-dur-micro) var(--mk-ease-out);
}

.a-stats-toggle:hover {
    background: var(--mk-surface-2);
}

.a-stats-toggle svg {
    transition: transform var(--mk-dur-short) var(--mk-ease-out);
}

.a-stats[data-open] .a-stats-toggle svg {
    transform: rotate(180deg);
}

.a-tile {
    min-width: 0;
    padding: 1rem 1.125rem;
    border-radius: var(--mk-r-card);
    background: var(--mk-surface);
}

.a-tile-head {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 1rem;
    margin-bottom: 0.875rem;
    font-size: 0.9375rem;
    font-weight: 600;
}

.a-cap {
    color: var(--mk-ink-3);
    font-size: 0.8125rem;
    font-weight: 450;
}

.a-big {
    display: flex;
    align-items: baseline;
    gap: 0.375rem;
    font-size: 1.75rem;
    font-weight: 700;
    line-height: 1.05;
    letter-spacing: -0.03em;
    font-variant-numeric: tabular-nums;
}

.a-big span:not([aria-live]) {
    color: var(--mk-ink-3);
    font-size: 0.9375rem;
    font-weight: 500;
    letter-spacing: 0;
}

/* Strip */
.a-strip {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 0.75rem;
}

@media (min-width: 64rem) {
    .a-strip {
        grid-template-columns:
            minmax(0, 1fr) minmax(0, 1.6fr) minmax(0, 1fr)
            minmax(0, 1.2fr);
    }
}

.a-streak,
.a-milestone,
.a-champ {
    display: flex;
    align-items: center;
    gap: 0.875rem;
}

.a-flame {
    width: 2.25rem;
    height: 2.25rem;
    flex: none;
    color: var(--mk-ink-3);
}

.a-streak[data-live] .a-flame {
    color: var(--mk-signal);
    animation: a-flicker 1.6s var(--mk-ease-out) infinite alternate;
}

@keyframes a-flicker {
    from {
        transform: scale(1) rotate(-3deg);
    }

    to {
        transform: scale(1.08) rotate(3deg);
    }
}

.mk[data-motion='off'] .a-streak[data-live] .a-flame {
    animation: none;
}

.a-counts {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 0.5rem;
}

.a-counts dt {
    color: var(--mk-ink-3);
    font-size: 0.75rem;
    white-space: nowrap;
}

.a-counts dd {
    font-size: 1.5rem;
    font-weight: 700;
    letter-spacing: -0.03em;
    font-variant-numeric: tabular-nums;
}

@media (max-width: 63.99rem) {
    .a-counts {
        grid-column: 1 / -1;
        order: -1;
    }
}

.a-ring {
    width: 3.25rem;
    height: 3.25rem;
    flex: none;
    transform: rotate(-90deg);
}

.a-ring circle {
    fill: none;
    stroke-width: 7;
}

.a-ring-track {
    stroke: var(--mk-surface-2);
}

.a-ring-fill {
    stroke: var(--mk-signal);
    stroke-linecap: round;
    transition: stroke-dasharray var(--mk-dur-long) var(--mk-ease-out);
}

.a-trophy {
    width: 2.25rem;
    height: 2.25rem;
    flex: none;
    color: var(--mk-fav);
}

.a-champ-name {
    overflow: hidden;
    font-size: 1rem;
    font-weight: 650;
    text-overflow: ellipsis;
    white-space: nowrap;
}

@media (max-width: 63.99rem) {
    .a-champ {
        grid-column: 1 / -1;
    }
}

/* Board */
.a-board {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 0.75rem;
    margin-top: 0.75rem;
}

@media (min-width: 64rem) {
    .a-board {
        grid-template-columns: repeat(2, minmax(0, 1fr));
    }
}

@media (min-width: 90rem) {
    .a-board {
        grid-template-columns: minmax(0, 1.5fr) repeat(3, minmax(0, 1fr));
    }
}

.a-heat-scroll {
    overflow-x: auto;
    scrollbar-width: thin;
}

/* Weeks share the tile's width, so the year fits without scrolling. */
.a-heat-months,
.a-heat-grid {
    display: grid;
    grid-auto-columns: minmax(0, 1fr);
    grid-auto-flow: column;
    gap: 0.1875rem;
    min-width: 20rem;
}

.a-heat-months {
    margin-bottom: 0.25rem;
    color: var(--mk-ink-3);
    font-size: 0.6875rem;
    white-space: nowrap;
}

.a-heat-col {
    display: grid;
    gap: 0.1875rem;
}

.a-heat-col .a-cell {
    width: 100%;
    height: auto;
    aspect-ratio: 1;
}

.a-cell {
    display: inline-block;
    width: 0.75rem;
    height: 0.75rem;
    border-radius: 0.1875rem;
    background: var(--mk-surface-2);
}

.a-cell[data-level='1'] {
    background: color-mix(in oklch, var(--mk-signal) 35%, var(--mk-surface-2));
}

.a-cell[data-level='2'] {
    background: color-mix(in oklch, var(--mk-signal) 60%, var(--mk-surface-2));
}

.a-cell[data-level='3'] {
    background: color-mix(in oklch, var(--mk-signal) 80%, var(--mk-surface-2));
}

.a-cell[data-level='4'] {
    background: var(--mk-signal);
}

.a-cell[data-future] {
    background: transparent;
}

.a-cell[data-today] {
    outline: 2px solid var(--mk-ink);
    outline-offset: -2px;
}

.a-heat-key {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: 0.25rem;
    margin-top: 0.625rem;
    color: var(--mk-ink-3);
    font-size: 0.6875rem;
}

.a-rank {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
}

.a-rank li {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr) 3.5rem 1.25rem;
    align-items: center;
    gap: 0.625rem;
    font-size: 0.875rem;
}

ul.a-rank li {
    grid-template-columns: minmax(0, 1fr) 3.5rem 1.25rem;
}

.a-rank-n {
    width: 1.375rem;
    height: 1.375rem;
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: 999px;
    background: var(--mk-surface-2);
    color: var(--mk-ink-2);
    font-size: 0.75rem;
    font-weight: 650;
}

.a-rank li[data-first] .a-rank-n {
    background: var(--mk-fav);
    color: var(--mk-bg);
}

.a-rank-name {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.a-rank-count {
    color: var(--mk-ink-2);
    text-align: right;
    font-variant-numeric: tabular-nums;
}

.a-meter {
    width: 100%;
    height: 0.5rem;
    border: 0;
    border-radius: 999px;
    background: var(--mk-surface-2);
    appearance: none;
}

.a-meter::-webkit-meter-bar {
    height: 0.5rem;
    border: 0;
    border-radius: 999px;
    background: var(--mk-surface-2);
}

.a-meter::-webkit-meter-optimum-value {
    border-radius: 999px;
    background: var(--mk-signal);
}

.a-meter::-moz-meter-bar {
    border-radius: 999px;
    background: var(--mk-signal);
}

.a-facts dl {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
}

.a-facts dl div {
    display: flex;
    justify-content: space-between;
    gap: 1rem;
    font-size: 0.875rem;
}

.a-facts dt {
    color: var(--mk-ink-3);
    white-space: nowrap;
}

.a-facts dd {
    overflow: hidden;
    font-weight: 550;
    text-align: right;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.a-badges {
    display: flex;
    flex-wrap: wrap;
    gap: 0.375rem;
    margin-top: 0.875rem;
}

.a-badges li {
    padding: 0.25rem 0.625rem;
    border: 1px dashed var(--mk-line-strong);
    border-radius: 999px;
    color: var(--mk-ink-3);
    font-size: 0.75rem;
}

.a-badges li[data-earned] {
    border: 1px solid transparent;
    background: color-mix(in oklch, var(--mk-fav) 22%, var(--mk-surface-2));
    color: var(--mk-ink);
    font-weight: 600;
}

/* Celebration toast */
.a-toast {
    position: fixed;
    top: 4.5rem;
    left: 50%;
    z-index: 60;
    display: flex;
    align-items: center;
    gap: 0.5rem;
    padding: 0.625rem 1.125rem;
    border-radius: 999px;
    background: var(--mk-signal);
    color: var(--mk-signal-ink);
    font-size: 0.9375rem;
    font-weight: 650;
    box-shadow: 0 14px 30px -14px var(--mk-shadow);
    transform: translateX(-50%);
}

.a-toast-enter-active {
    transition:
        opacity var(--mk-dur-short) var(--mk-ease-out),
        transform var(--mk-dur-long) var(--mk-ease-out);
}

.a-toast-leave-active {
    transition:
        opacity var(--mk-dur-short) var(--mk-ease-in),
        transform var(--mk-dur-short) var(--mk-ease-in);
}

.a-toast-enter-from {
    opacity: 0;
    transform: translate(-50%, -0.75rem) scale(0.9);
}

.a-toast-leave-to {
    opacity: 0;
    transform: translate(-50%, -0.5rem);
}
</style>

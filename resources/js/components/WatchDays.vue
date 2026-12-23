<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useWatchDays } from '@/composables/useWatchDays';

const props = defineProps<{
    /** ISO timestamps, oldest first. Undefined while loading. */
    times?: string[];
}>();

const { weeks, activeDays, peakWeekday } = useWatchDays(
    () => props.times ?? [],
);

const dayFormat = new Intl.DateTimeFormat(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
});
const monthFormat = new Intl.DateTimeFormat(undefined, { month: 'short' });
const weekdayFormat = new Intl.DateTimeFormat(undefined, { weekday: 'short' });

// A month is named over the first week that starts in it. The first column
// stays blank when the next month begins too soon to leave room for both.
const months = computed(() =>
    weeks.value.map((week, i) => {
        const month = week[0].date.getMonth();
        const isNew = weeks.value[i - 1]?.[0].date.getMonth() !== month;
        const crowded =
            i === 0 &&
            weeks.value.slice(1, 3).some((w) => w[0].date.getMonth() !== month);

        return isNew && !crowded ? monthFormat.format(week[0].date) : '';
    }),
);

const weekdays = computed(() =>
    weeks.value[0].map((day) => weekdayFormat.format(day.date)),
);

const watchedOn = (count: number, date: Date) =>
    `${dayFormat.format(date)}: ${count === 0 ? 'nothing' : count} watched`;

// On a phone the year is wider than the screen: start at this week. The grid
// renders only once the times arrive, so this runs when its element appears.
// A new feed brings a new element. A stats refresh keeps the element, and with
// it the place the user scrolled to.
const scroller = ref<HTMLElement | null>(null);

watch(scroller, (el) => el?.scrollTo({ left: el.scrollWidth }), {
    flush: 'post',
});
</script>

<template>
    <div class="days">
        <div v-if="!times" class="feed-skeleton days-loading" />
        <p v-else-if="times.length === 0" class="days-empty">
            No watches yet. Open a video or mark one watched, and the day fills
            in here.
        </p>
        <template v-else>
            <div class="days-summary">
                <p>
                    <strong>{{ activeDays }}</strong>
                    {{ activeDays === 1 ? 'day' : 'days' }} with a watch
                </p>
                <p v-if="peakWeekday">
                    Most often on <strong>{{ peakWeekday }}</strong>
                </p>
            </div>

            <div class="days-chart">
                <div class="days-weekdays" aria-hidden="true">
                    <span v-for="day in weekdays" :key="day">{{ day }}</span>
                </div>
                <div
                    ref="scroller"
                    class="days-scroll"
                    role="img"
                    tabindex="0"
                    :aria-label="`Watch days by week: ${activeDays} days with a watch${peakWeekday ? `, most often on ${peakWeekday}` : ''}`"
                >
                    <div
                        v-for="(week, i) in weeks"
                        :key="week[0].key"
                        class="days-week"
                    >
                        <span class="days-month">{{ months[i] }}</span>
                        <span
                            v-for="day in week"
                            :key="day.key"
                            class="days-cell"
                            :data-level="day.level"
                            :data-future="day.future || undefined"
                            :data-today="day.today || undefined"
                            :title="
                                day.future
                                    ? undefined
                                    : watchedOn(day.count, day.date)
                            "
                        />
                    </div>
                </div>
            </div>

            <div class="days-key" aria-hidden="true">
                Less
                <span
                    v-for="level in 5"
                    :key="level"
                    class="days-cell"
                    :data-level="level - 1"
                />
                More
            </div>
        </template>
    </div>
</template>

<style scoped>
.days {
    --cell: 1rem;
    --cell-gap: 0.25rem;
    padding: 1rem 1.125rem;
    border-radius: var(--radius-card);
    background: var(--card);
}

.days-loading {
    height: 11rem;
    border-radius: var(--radius);
}

.days-empty {
    max-width: 60ch;
    color: var(--muted-foreground);
    font-size: 0.875rem;
}

.days-summary {
    display: flex;
    flex-wrap: wrap;
    gap: 0.25rem 1.5rem;
    margin-bottom: 1rem;
    color: var(--muted-foreground);
    font-size: 0.875rem;
}

.days-summary strong {
    color: var(--foreground);
    font-weight: 600;
    font-variant-numeric: tabular-nums;
}

.days-chart {
    display: flex;
    gap: 0.625rem;
}

.days-weekdays {
    display: grid;
    flex: none;
    grid-template-rows: repeat(7, 1fr);
    gap: var(--cell-gap);
    padding-top: 1.25rem;
    color: var(--subtle-foreground);
    font-size: 0.75rem;
    line-height: 1;
}

.days-weekdays span {
    display: flex;
    align-items: center;
}

.days-scroll {
    display: flex;
    min-width: 0;
    flex: 1;
    gap: var(--cell-gap);
    overflow-x: auto;
    scrollbar-width: thin;
}

.days-scroll:focus-visible {
    outline: 2px solid var(--ring);
    outline-offset: 2px;
}

/* Weeks share the width, up to a size where a short history still reads as
   a calendar. */
.days-week {
    display: flex;
    min-width: var(--cell);
    max-width: 1.75rem;
    flex: 1;
    flex-direction: column;
    gap: var(--cell-gap);
}

.days-month {
    height: 1rem;
    color: var(--subtle-foreground);
    font-size: 0.75rem;
    line-height: 1;
    white-space: nowrap;
}

.days-cell {
    display: block;
    aspect-ratio: 1;
    border-radius: 0.25rem;
    background: var(--muted);
}

.days-cell[data-level='1'] {
    background: color-mix(in oklch, var(--cherry) 35%, var(--muted));
}

.days-cell[data-level='2'] {
    background: color-mix(in oklch, var(--cherry) 60%, var(--muted));
}

.days-cell[data-level='3'] {
    background: color-mix(in oklch, var(--cherry) 80%, var(--muted));
}

.days-cell[data-level='4'] {
    background: var(--cherry);
}

.days-cell[data-future] {
    background: transparent;
}

.days-cell[data-today] {
    outline: 2px solid var(--foreground);
    outline-offset: -2px;
}

.days-key {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: 0.25rem;
    margin-top: 0.75rem;
    color: var(--subtle-foreground);
    font-size: 0.75rem;
}

.days-key .days-cell {
    width: 0.75rem;
}
</style>

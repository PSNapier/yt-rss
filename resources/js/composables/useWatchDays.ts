import { computed } from 'vue';

export interface WatchDay {
    key: string;
    date: Date;
    count: number;
    level: 0 | 1 | 2 | 3 | 4;
    future: boolean;
    today: boolean;
}

const DAY_MS = 86_400_000;
const MIN_WEEKS = 26;
const MAX_WEEKS = 53;

/** Fewer watches than this say nothing about a favourite weekday. */
const MIN_FOR_PEAK = 3;

const dayKey = (d: Date) =>
    `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;

/** Local midnight on the Monday of the week containing `d`. */
function startOfWeek(d: Date): Date {
    const monday = new Date(d);
    monday.setHours(0, 0, 0, 0);
    monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));

    return monday;
}

/** Groups watch timestamps (ISO, oldest first) into the viewer's local days. */
export function useWatchDays(times: () => string[]) {
    const dates = computed(() => times().map((time) => new Date(time)));

    const perDay = computed(() => {
        const counts = new Map<string, number>();

        for (const date of dates.value) {
            const key = dayKey(date);
            counts.set(key, (counts.get(key) ?? 0) + 1);
        }

        return counts;
    });

    /** Week columns, Monday first, from the first watch to this week. */
    const weeks = computed<WatchDay[][]>(() => {
        const now = new Date();
        const thisWeek = startOfWeek(now);
        const firstWeek = startOfWeek(dates.value[0] ?? now);
        // Rounded, because a daylight saving change makes one week uneven.
        const span =
            Math.round(
                (thisWeek.getTime() - firstWeek.getTime()) / (7 * DAY_MS),
            ) + 1;
        const total = Math.min(MAX_WEEKS, Math.max(MIN_WEEKS, span));
        const max = Math.max(1, ...perDay.value.values());

        return Array.from({ length: total }, (_, week) =>
            Array.from({ length: 7 }, (_, day) => {
                const date = new Date(thisWeek);
                date.setDate(date.getDate() - (total - 1 - week) * 7 + day);
                const key = dayKey(date);
                const count = perDay.value.get(key) ?? 0;

                return {
                    key,
                    date,
                    count,
                    level: Math.ceil((count / max) * 4) as WatchDay['level'],
                    future: date > now,
                    today: key === dayKey(now),
                };
            }),
        );
    });

    const activeDays = computed(() => perDay.value.size);

    /** The weekday with the most watches, once there are enough to tell. */
    const peakWeekday = computed(() => {
        if (dates.value.length < MIN_FOR_PEAK) {
            return null;
        }

        const counts = Array<number>(7).fill(0);

        for (const date of dates.value) {
            counts[date.getDay()]++;
        }

        const best = counts.indexOf(Math.max(...counts));

        // 7 January 2024 was a Sunday, which getDay() numbers 0.
        return new Intl.DateTimeFormat(undefined, { weekday: 'long' }).format(
            new Date(2024, 0, 7 + best),
        );
    });

    return { weeks, activeDays, peakWeekday };
}

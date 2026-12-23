import { computed, reactive, watch } from 'vue';
import type { ComputedRef } from 'vue';
import type { MockVideo } from './useMockupFeed';

/**
 * Watch stats for the mockups. Everything here is derived from real data:
 * the server's watch log (every video the user marked watched, with its
 * timestamp) plus marks made in this session, which count from the moment
 * they are made. Nothing is a target or a backlog: no "left to watch".
 */

export interface WatchEntry {
    video: string;
    channel_id: number;
    channel: string;
    groups: number[];
    at: string;
}

export interface GroupMeta {
    id: number;
    name: string;
}

export interface ChannelTally {
    id: number;
    name: string;
    count: number;
}

export interface HeatCell {
    key: string;
    date: Date;
    count: number;
    level: 0 | 1 | 2 | 3 | 4;
    future: boolean;
    today: boolean;
}

/** Milestones for total videos watched. */
export const MILESTONES = [1, 5, 10, 25, 50, 100, 250, 500, 1000, 2500];

const DAY = 86_400_000;

function dayKey(d: Date): string {
    return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}

function startOfDay(d: Date): Date {
    const x = new Date(d);
    x.setHours(0, 0, 0, 0);

    return x;
}

/** Monday of the week containing d. */
function startOfWeek(d: Date): Date {
    const x = startOfDay(d);
    x.setDate(x.getDate() - ((x.getDay() + 6) % 7));

    return x;
}

export function useWatchStats(
    serverLog: () => WatchEntry[] | undefined,
    items: MockVideo[],
    groupsOf: (channelId: number) => number[],
    groupMeta: () => GroupMeta[],
) {
    // Session marks: when each video turned watched here, and server entries
    // the user un-marked here.
    const markedAt = reactive(new Map<string, string>());

    watch(
        () =>
            items
                .filter((v) => v.user_state === 'watched')
                .map((v) => v.youtube_video_id),
        (ids) => {
            const now = new Date().toISOString();

            for (const id of ids) {
                if (!markedAt.has(id)) {
                    markedAt.set(id, now);
                }
            }

            for (const id of [...markedAt.keys()]) {
                if (!ids.includes(id)) {
                    markedAt.delete(id);
                }
            }
        },
    );

    const loaded = computed(() => serverLog() !== undefined);

    const log: ComputedRef<WatchEntry[]> = computed(() => {
        const server = serverLog() ?? [];
        const serverIds = new Set(server.map((e) => e.video));
        const byId = new Map(items.map((v) => [v.youtube_video_id, v]));

        const kept = server.filter((e) => {
            const v = byId.get(e.video);

            return !v || v.user_state === 'watched';
        });

        const session: WatchEntry[] = [];

        for (const [id, at] of markedAt) {
            const v = byId.get(id);

            if (!v || serverIds.has(id)) {
                continue;
            }

            session.push({
                video: id,
                channel_id: v.channel.id,
                channel: v.channel.name,
                groups: groupsOf(v.channel.id),
                at,
            });
        }

        return [...kept, ...session];
    });

    const now = () => new Date();

    const perDay = computed(() => {
        const map = new Map<string, number>();

        for (const e of log.value) {
            const k = dayKey(new Date(e.at));
            map.set(k, (map.get(k) ?? 0) + 1);
        }

        return map;
    });

    const total = computed(() => log.value.length);

    const countSince = (since: Date) =>
        log.value.filter((e) => new Date(e.at) >= since).length;

    const today = computed(() => countSince(startOfDay(now())));
    const thisWeek = computed(() => countSince(startOfWeek(now())));
    const thisMonth = computed(() => {
        const d = startOfDay(now());
        d.setDate(1);

        return countSince(d);
    });

    /** Consecutive days with a watch, ending today (or yesterday, still alive). */
    const streak = computed(() => {
        const d = startOfDay(now());

        if (!perDay.value.has(dayKey(d))) {
            d.setDate(d.getDate() - 1);
        }

        let n = 0;

        while (perDay.value.has(dayKey(d))) {
            n++;
            d.setDate(d.getDate() - 1);
        }

        return n;
    });

    const streakLive = computed(() =>
        perDay.value.has(dayKey(startOfDay(now()))),
    );

    const bestStreak = computed(() => {
        const days = [...perDay.value.keys()]
            .map((k) => {
                const [y, m, d] = k.split('-').map(Number);

                return new Date(y, m - 1, d).getTime();
            })
            .sort((a, b) => a - b);

        let best = 0;
        let run = 0;
        let prev = 0;

        for (const t of days) {
            run = prev && Math.round((t - prev) / DAY) === 1 ? run + 1 : 1;
            best = Math.max(best, run);
            prev = t;
        }

        return best;
    });

    const activeDays = computed(() => perDay.value.size);

    /** Week columns, Monday first, from the first watch (at least 20 weeks). */
    const heatmap = computed<HeatCell[][]>(() => {
        const end = startOfWeek(now());
        const first = log.value.length
            ? startOfWeek(new Date(log.value[0].at))
            : end;
        const span = Math.round((end.getTime() - first.getTime()) / (7 * DAY));
        const weeks = Math.min(53, Math.max(20, span + 1));
        const max = Math.max(1, ...perDay.value.values());
        const todayKey = dayKey(now());
        const cols: HeatCell[][] = [];

        for (let w = weeks - 1; w >= 0; w--) {
            const col: HeatCell[] = [];

            for (let d = 0; d < 7; d++) {
                const date = new Date(end);
                date.setDate(end.getDate() - w * 7 + d);
                const key = dayKey(date);
                const count = perDay.value.get(key) ?? 0;
                const level = count === 0 ? 0 : Math.ceil((count / max) * 4);

                col.push({
                    key,
                    date,
                    count,
                    level: level as HeatCell['level'],
                    future: date > now(),
                    today: key === todayKey,
                });
            }

            cols.push(col);
        }

        return cols;
    });

    const tally = (entries: WatchEntry[]): ChannelTally[] => {
        const map = new Map<number, ChannelTally>();

        for (const e of entries) {
            const t = map.get(e.channel_id) ?? {
                id: e.channel_id,
                name: e.channel,
                count: 0,
            };
            t.count++;
            map.set(e.channel_id, t);
        }

        return [...map.values()].sort((a, b) => b.count - a.count);
    };

    const topChannels = computed(() => tally(log.value).slice(0, 5));

    const topRecent = computed(
        () =>
            tally(
                log.value.filter(
                    (e) =>
                        new Date(e.at).getTime() >= now().getTime() - 30 * DAY,
                ),
            )[0] ?? null,
    );

    const channelsWatched = computed(
        () => new Set(log.value.map((e) => e.channel_id)).size,
    );

    const groupSplit = computed(() => {
        const meta = groupMeta();
        const counts = new Map<number, number>();
        let ungrouped = 0;

        for (const e of log.value) {
            const gs = e.groups.length ? e.groups : groupsOf(e.channel_id);

            if (gs.length === 0) {
                ungrouped++;
            }

            for (const g of gs) {
                counts.set(g, (counts.get(g) ?? 0) + 1);
            }
        }

        const rows = meta
            .map((g) => ({
                id: g.id,
                name: g.name,
                count: counts.get(g.id) ?? 0,
            }))
            .filter((r) => r.count > 0);

        if (ungrouped > 0) {
            rows.push({ id: 0, name: 'Ungrouped', count: ungrouped });
        }

        return rows.sort((a, b) => b.count - a.count);
    });

    /** The weekday with the most watches, once there are enough to say. */
    const peakDay = computed(() => {
        if (log.value.length < 3) {
            return null;
        }

        const counts = new Array(7).fill(0) as number[];

        for (const e of log.value) {
            counts[new Date(e.at).getDay()]++;
        }

        const best = counts.indexOf(Math.max(...counts));

        return new Intl.DateTimeFormat(undefined, { weekday: 'long' }).format(
            new Date(2024, 0, 7 + best),
        );
    });

    const milestone = computed(() => {
        const next = MILESTONES.find((m) => m > total.value) ?? null;
        const prev =
            [...MILESTONES].reverse().find((m) => m <= total.value) ?? 0;

        return {
            reached: prev,
            next,
            progress: next ? (total.value - prev) / (next - prev) : 1,
        };
    });

    /** Badges earned from the log. Each is a fact about the history. */
    const badges = computed(() => {
        const list: { key: string; label: string; earned: boolean }[] = [
            { key: 'first', label: 'First watch', earned: total.value >= 1 },
            { key: 'ten', label: '10 watched', earned: total.value >= 10 },
            {
                key: 'fan',
                label: '5 from one channel',
                earned: (topChannels.value[0]?.count ?? 0) >= 5,
            },
            {
                key: 'streak3',
                label: '3-day streak',
                earned: bestStreak.value >= 3,
            },
            {
                key: 'explorer',
                label: '10 channels',
                earned: channelsWatched.value >= 10,
            },
            {
                key: 'groups',
                label: 'Every group',
                earned:
                    groupMeta().length > 0 &&
                    groupSplit.value.filter((g) => g.id !== 0).length >=
                        groupMeta().length,
            },
        ];

        return list;
    });

    return {
        loaded,
        log,
        total,
        today,
        thisWeek,
        thisMonth,
        streak,
        streakLive,
        bestStreak,
        activeDays,
        heatmap,
        topChannels,
        topRecent,
        channelsWatched,
        groupSplit,
        peakDay,
        milestone,
        badges,
    };
}

export type WatchStats = ReturnType<typeof useWatchStats>;

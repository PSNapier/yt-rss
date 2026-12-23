import type { FeedVideo } from '@/types';

export interface DateBucket {
    id: string;
    label: string;
    items: FeedVideo[];
}

function startOfDay(offsetDays: number): Date {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - offsetDays);

    return d;
}

const monthLabel = new Intl.DateTimeFormat(undefined, {
    month: 'long',
    year: 'numeric',
});

/** Groups videos, newest first, into recent days and then calendar months. */
export function bucketByDate(videos: FeedVideo[]): DateBucket[] {
    const recent = [
        { id: 'today', label: 'Today', since: startOfDay(0) },
        { id: 'yesterday', label: 'Yesterday', since: startOfDay(2) },
        { id: 'week', label: 'Earlier this week', since: startOfDay(7) },
    ];
    const buckets = new Map<string, DateBucket>();

    for (const video of videos) {
        const published = new Date(video.published_at);
        const { id, label } = recent.find((r) => published >= r.since) ?? {
            id: `${published.getFullYear()}-${published.getMonth()}`,
            label: monthLabel.format(published),
        };

        if (!buckets.has(id)) {
            buckets.set(id, { id, label, items: [] });
        }

        buckets.get(id)!.items.push(video);
    }

    return [...buckets.values()];
}

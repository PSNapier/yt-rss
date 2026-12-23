import type { FeedVideo } from '@/types';

// Module-scoped cache of loaded feed state, keyed by feed identity
// (e.g. `group:12` or `all`). It persists across Inertia SPA navigations
// because the JS runtime stays alive between `<Link>` visits, so returning
// to a feed can restore its already-loaded videos and cursor instead of
// resetting to page one. A full page reload clears it.

export interface FeedCacheEntry<T> {
    items: T[];
    nextUrl: string | null;
}

const cache = new Map<string, FeedCacheEntry<unknown>>();

export function getFeedCache<T>(key: string): FeedCacheEntry<T> | undefined {
    return cache.get(key) as FeedCacheEntry<T> | undefined;
}

export function saveFeedCache<T extends object>(
    key: string,
    entry: FeedCacheEntry<T>,
): void {
    // Store shallow copies so the cache is decoupled from the component's
    // reactive state once it unmounts.
    cache.set(key, {
        items: entry.items.map((v) => ({ ...v })),
        nextUrl: entry.nextUrl,
    });
}

// Drop all cached feed state. Call after changes that alter what the feed
// should show (e.g. editing per-channel caps) so the next visit refetches.
export function clearFeedCache(): void {
    cache.clear();
}

// Drop cached state for specific feeds only (e.g. `all`, `group:12`).
export function forgetFeedCache(keys: Iterable<string>): void {
    for (const key of keys) {
        cache.delete(key);
    }
}

// A star belongs to the channel, so it changes in every cached feed at once.
export function starChannelInCache(channelId: number, starred: boolean): void {
    for (const entry of cache.values()) {
        for (const video of entry.items as FeedVideo[]) {
            if (video.channel.id === channelId) {
                video.channel_is_favorite = starred;
            }
        }
    }
}

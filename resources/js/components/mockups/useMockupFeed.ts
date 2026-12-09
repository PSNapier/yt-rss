import { usePage } from '@inertiajs/vue3';
import { computed, onMounted, onUnmounted, reactive, ref, watch } from 'vue';
import type { Ref } from 'vue';
import type { FeedStats } from '@/components/FeedStatsCard.vue';
import type { ChannelGroupMap } from '@/composables/useUnsubscribeMode';

/**
 * Mockup copy of the feed's data handling. Same props as Videos/Feed, but
 * every action (watched, hide, cap, preferences, unsubscribe, favourite) is
 * local state only. Nothing here writes to the server.
 */

export interface MockChannel {
    id: number;
    channel_id: string;
    name: string;
}

export interface MockVideo {
    id: number;
    youtube_video_id: string;
    title: string;
    thumbnail_url: string | null;
    published_at: string;
    user_state: 'watched' | 'hidden' | null;
    channel_is_favorite: boolean;
    channel: MockChannel;
}

export interface CursorPaginator<T> {
    data: T[];
    next_cursor: string | null;
    prev_cursor: string | null;
    next_page_url: string | null;
}

export interface MockFeedProps {
    videos?: CursorPaginator<MockVideo>;
    stats?: FeedStats;
    capEnabled?: boolean;
    showWatched?: boolean;
    starredOnly?: boolean;
    channelGroupMap?: ChannelGroupMap;
    watchLog?: import('./useWatchStats').WatchEntry[];
}

export interface Bucket {
    id: string;
    label: string;
    items: MockVideo[];
}

const MIN_VISIBLE = 15;

function startOfDay(offsetDays: number): Date {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - offsetDays);

    return d;
}

export function hiResThumb(video: MockVideo): string {
    return `https://i.ytimg.com/vi/${video.youtube_video_id}/maxresdefault.jpg`;
}

export function videoUrl(video: MockVideo): string {
    return `https://www.youtube.com/watch?v=${video.youtube_video_id}`;
}

export function useMockupFeed(props: MockFeedProps) {
    const items = reactive<MockVideo[]>([]);
    const nextUrl = ref<string | null>(null);
    const loadingMore = ref(false);
    const showWatched = ref(props.showWatched ?? true);
    const starredOnly = ref(props.starredOnly ?? false);
    const capOn = ref(props.capEnabled ?? false);
    const unsubActive = ref(false);
    const unsubSelected = reactive(new Map<number, MockChannel>());
    const favouriteOverrides = reactive(new Map<number, boolean>());
    const removedChannels = reactive(new Set<number>());
    const page = usePage();

    watch(
        () => props.videos,
        (v) => {
            if (!v) {
                return;
            }

            items.splice(0, items.length, ...v.data.map((x) => ({ ...x })));
            nextUrl.value = v.next_page_url;
        },
        { immediate: true },
    );

    const loaded = computed(() => props.videos !== undefined);

    const isFavourite = (video: MockVideo): boolean =>
        favouriteOverrides.get(video.channel.id) ?? video.channel_is_favorite;

    const setState = (video: MockVideo, state: MockVideo['user_state']) => {
        video.user_state = state;
    };

    const toggleWatched = (video: MockVideo) =>
        setState(video, video.user_state === 'watched' ? null : 'watched');

    const hide = (video: MockVideo) => setState(video, 'hidden');

    const toggleFavourite = (video: MockVideo) => {
        favouriteOverrides.set(video.channel.id, !isFavourite(video));
    };

    const toggleUnsubMode = () => {
        unsubActive.value = !unsubActive.value;

        if (!unsubActive.value) {
            unsubSelected.clear();
        }
    };

    const toggleUnsubChannel = (video: MockVideo) => {
        if (unsubSelected.has(video.channel.id)) {
            unsubSelected.delete(video.channel.id);
        } else {
            unsubSelected.set(video.channel.id, video.channel);
        }
    };

    // Local stand-in for the unsubscribe request: drop the channels' videos.
    const confirmUnsub = () => {
        for (const id of unsubSelected.keys()) {
            removedChannels.add(id);
        }

        unsubSelected.clear();
        unsubActive.value = false;
    };

    const visible = computed(() => {
        let list = items.filter(
            (v) =>
                v.user_state !== 'hidden' &&
                !removedChannels.has(v.channel.id) &&
                (showWatched.value || v.user_state !== 'watched') &&
                (!starredOnly.value || isFavourite(v)),
        );

        // Local stand-in for the server cap: newest unwatched per channel.
        if (capOn.value) {
            const seen = new Set<number>();
            list = list.filter((v) => {
                if (v.user_state === 'watched' || seen.has(v.channel.id)) {
                    return false;
                }

                seen.add(v.channel.id);

                return true;
            });
        }

        return list;
    });

    const buckets = computed<Bucket[]>(() => {
        const today = startOfDay(0);
        const yesterday = startOfDay(2);
        const weekStart = startOfDay(7);

        const sections: Bucket[] = [
            { id: 'today', label: 'Today', items: [] },
            { id: 'yesterday', label: 'Yesterday', items: [] },
            { id: 'week', label: 'Earlier this week', items: [] },
        ];

        // Mockup proposal: "Older" splits by calendar month, so a feed that
        // is weeks behind still has structure instead of one long bucket.
        const months = new Map<string, Bucket>();
        const monthLabel = new Intl.DateTimeFormat(undefined, {
            month: 'long',
            year: 'numeric',
        });

        for (const v of visible.value) {
            const pub = new Date(v.published_at);

            if (pub >= today) {
                sections[0].items.push(v);
            } else if (pub >= yesterday) {
                sections[1].items.push(v);
            } else if (pub >= weekStart) {
                sections[2].items.push(v);
            } else {
                const key = `${pub.getFullYear()}-${pub.getMonth()}`;

                if (!months.has(key)) {
                    months.set(key, {
                        id: `month-${key}`,
                        label: monthLabel.format(pub),
                        items: [],
                    });
                }

                months.get(key)!.items.push(v);
            }
        }

        sections.push(...months.values());

        return sections.filter((s) => s.items.length > 0);
    });

    const loadMore = async (): Promise<boolean> => {
        if (loadingMore.value || !nextUrl.value) {
            return false;
        }

        loadingMore.value = true;

        try {
            const res = await fetch(nextUrl.value, {
                headers: {
                    'X-Inertia': 'true',
                    'X-Inertia-Version': String(page.version ?? ''),
                    'X-Inertia-Partial-Component': 'mockups/Feed',
                    'X-Inertia-Partial-Data': 'videos',
                    Accept: 'text/html, application/xhtml+xml',
                },
            });

            if (!res.ok) {
                return false;
            }

            const json = await res.json();
            const data = json?.props?.videos as
                | CursorPaginator<MockVideo>
                | undefined;

            if (!data) {
                return false;
            }

            const have = new Set(items.map((v) => v.youtube_video_id));
            items.push(
                ...data.data.filter((v) => !have.has(v.youtube_video_id)),
            );
            nextUrl.value = data.next_page_url;

            return true;
        } finally {
            loadingMore.value = false;
        }
    };

    const autoFillFailed = ref(false);

    watch(
        [() => visible.value.length, nextUrl, loadingMore],
        async () => {
            if (
                autoFillFailed.value ||
                loadingMore.value ||
                !nextUrl.value ||
                visible.value.length >= MIN_VISIBLE
            ) {
                return;
            }

            if (!(await loadMore())) {
                autoFillFailed.value = true;
            }
        },
        { immediate: true },
    );

    return {
        items,
        loaded,
        visible,
        buckets,
        nextUrl,
        loadingMore,
        loadMore,
        showWatched,
        starredOnly,
        capOn,
        unsubActive,
        unsubSelected,
        isFavourite,
        toggleWatched,
        hide,
        toggleFavourite,
        toggleUnsubMode,
        toggleUnsubChannel,
        confirmUnsub,
    };
}

export type MockFeed = ReturnType<typeof useMockupFeed>;

/** Calls loadMore when the sentinel scrolls into view. */
export function useInfiniteSentinel(
    sentinel: Ref<HTMLElement | null>,
    loadMore: () => Promise<boolean>,
) {
    let observer: IntersectionObserver | null = null;

    onMounted(() => {
        observer = new IntersectionObserver(
            (entries) => {
                if (entries.some((e) => e.isIntersecting)) {
                    loadMore();
                }
            },
            { rootMargin: '600px 0px' },
        );

        if (sentinel.value) {
            observer.observe(sentinel.value);
        }
    });

    onUnmounted(() => observer?.disconnect());
}

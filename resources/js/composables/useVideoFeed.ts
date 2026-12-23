import { router, usePage } from '@inertiajs/vue3';
import {
    computed,
    nextTick,
    onMounted,
    onUnmounted,
    reactive,
    ref,
    watch,
} from 'vue';
import { toast } from 'vue-sonner';
import {
    clearFeedCache,
    forgetFeedCache,
    getFeedCache,
    saveFeedCache,
    starChannelInCache,
} from '@/composables/useFeedCache';
import {
    beginFeedScroll,
    endFeedScroll,
    onFeedScroll,
} from '@/composables/useFeedScroll';
import { useUnsubscribeMode } from '@/composables/useUnsubscribeMode';
import type { ChannelGroupMap } from '@/composables/useUnsubscribeMode';
import { bucketByDate } from '@/lib/bucketByDate';
import { sendJson } from '@/lib/sendJson';
import feed from '@/routes/feed';
import subscriptions from '@/routes/subscriptions';
import videoRoutes from '@/routes/videos';
import type { CursorPaginator, FeedVideo } from '@/types';

export interface VideoFeedProps {
    videos?: CursorPaginator<FeedVideo>;
    capEnabled?: boolean;
    showWatched?: boolean;
    starredOnly?: boolean;
    channelGroupMap?: ChannelGroupMap;
}

/** Cards that must show before the feed stops loading on its own. */
const MIN_VISIBLE = 15;

/** How far below the window the next page starts loading. */
const PRELOAD_PX = 600;

const STATS_REFRESH_MS = 1000;

/**
 * Everything the All Videos, group and Shorts feeds share: loaded pages and
 * their cache, scroll memory, filters, card actions, unsubscribe mode, date
 * sections and infinite scroll.
 */
export function useVideoFeed(
    props: VideoFeedProps,
    options: {
        /** Cache identity, e.g. `all` or `group:12`. May change in place. */
        cacheKey: () => string;
        /** The Inertia page component, for partial requests. */
        component: string;
        groupId?: () => number;
        /** False keeps "show watched" local to the page (Shorts). */
        savePreferences?: boolean;
    },
) {
    const page = usePage();
    const items = reactive<FeedVideo[]>([]);
    const nextUrl = ref<string | null>(null);
    const loadingMore = ref(false);
    const loadFailed = ref(false);
    const capOn = ref(props.capEnabled ?? false);
    const showWatched = ref(props.showWatched ?? true);
    const starredOnly = ref(props.starredOnly ?? false);
    const feedKey = ref('');

    // True once the current feed was restored from cache, so the deferred
    // first page that arrives on navigation is ignored instead of replacing
    // the longer restored list.
    let restored = false;

    // While a changed filter refetches, the cursor on hand belongs to the old
    // list: do not load from it or cache it.
    const refetching = ref(false);

    const applyItems = (data: FeedVideo[], next: string | null) => {
        items.splice(0, items.length, ...data);
        nextUrl.value = next;
        loadFailed.value = false;
    };

    // Runs on setup and when the group changes: Inertia reuses the page
    // component between groups.
    watch(
        options.cacheKey,
        (key) => {
            feedKey.value = key;
            loadingMore.value = false;
            refetching.value = false;
            beginFeedScroll(key, nextTick);

            const cached = getFeedCache<FeedVideo>(key);
            restored = (cached?.items.length ?? 0) > 0;
            applyItems(cached?.items ?? [], cached?.nextUrl ?? null);
        },
        { immediate: true },
    );

    watch(
        () => props.videos,
        (videos) => {
            if (!videos) {
                return;
            }

            if (restored) {
                restored = false;

                return;
            }

            applyItems(videos.data, videos.next_page_url);
        },
        { immediate: true },
    );

    watch(
        [items, nextUrl],
        () => {
            if (!refetching.value) {
                saveFeedCache(feedKey.value, { items, nextUrl: nextUrl.value });
            }
        },
        { deep: true },
    );

    /** Nothing to show yet, and the first page is still on its way. */
    const loading = computed(() => items.length === 0 && !props.videos);

    const visible = computed(() =>
        items.filter(
            (v) =>
                v.user_state !== 'hidden' &&
                (showWatched.value || v.user_state !== 'watched') &&
                (!starredOnly.value || v.channel_is_favorite),
        ),
    );

    const buckets = computed(() => bucketByDate(visible.value));

    /** Replace the list with a new first page. The old cards stay until then. */
    const refetch = () => {
        const key = feedKey.value;
        restored = false;
        refetching.value = true;
        forgetFeedCache([key]);
        router.reload({
            only: ['videos'],
            onFinish: () => {
                if (key === feedKey.value) {
                    refetching.value = false;
                }
            },
        });
    };

    // Card actions update the page first, then save.

    let statsTimer: ReturnType<typeof setTimeout> | undefined;

    const refreshStats = () => {
        clearTimeout(statsTimer);
        statsTimer = setTimeout(
            () => router.reload({ only: ['stats'] }),
            STATS_REFRESH_MS,
        );
    };

    /** Resolves to false, and says so, when the server did not save. */
    const save = async (request: Promise<Response>): Promise<boolean> => {
        const ok = await request.then(
            (response) => response.ok,
            () => false,
        );

        if (!ok) {
            toast.error('That did not save. Try again.');
        }

        return ok;
    };

    const setState = async (
        video: FeedVideo,
        state: FeedVideo['user_state'],
    ) => {
        const before = video.user_state;
        const key = feedKey.value;
        video.user_state = state;

        const ok = await save(
            sendJson(videoRoutes.state.store(video.youtube_video_id).url, {
                state,
            }),
        );

        if (!ok) {
            video.user_state = before;

            return;
        }

        if (key !== feedKey.value) {
            return;
        }

        refreshStats();

        // With the cap on, a state change alters which unwatched video each
        // channel surfaces. A partial reload keeps the current cards on
        // screen until the new list lands.
        if (capOn.value) {
            refetch();
        }
    };

    const toggleWatched = (video: FeedVideo) =>
        setState(video, video.user_state === 'watched' ? null : 'watched');

    const markWatched = (video: FeedVideo) => {
        if (video.user_state !== 'watched') {
            setState(video, 'watched');
        }
    };

    const hide = (video: FeedVideo) => setState(video, 'hidden');

    const setStarred = (channelId: number, starred: boolean) => {
        for (const video of items) {
            if (video.channel.id === channelId) {
                video.channel_is_favorite = starred;
            }
        }

        starChannelInCache(channelId, starred);
    };

    const toggleStar = async (video: FeedVideo) => {
        const { id } = video.channel;
        const starred = !video.channel_is_favorite;
        setStarred(id, starred);

        const ok = await save(
            sendJson(
                subscriptions.toggleFavorite(id).url,
                { is_favorite: starred },
                'PATCH',
            ),
        );

        if (ok) {
            refreshStats();
        } else {
            setStarred(id, !starred);
        }
    };

    // Filters

    const toggleCap = () => {
        capOn.value = !capOn.value;
        router.post(
            feed.cap().url,
            { enabled: capOn.value },
            {
                preserveScroll: true,
                preserveState: true,
                onSuccess: () => {
                    // The cap is per user, so every cached feed is stale.
                    clearFeedCache();
                    refetch();
                },
            },
        );
    };

    const toggleShowWatched = () => {
        showWatched.value = !showWatched.value;

        if (options.savePreferences !== false) {
            save(
                sendJson(feed.preferences().url, {
                    show_watched: showWatched.value,
                }),
            );
        }
    };

    const toggleStarredOnly = () => {
        starredOnly.value = !starredOnly.value;
        save(
            sendJson(feed.preferences().url, {
                starred_only: starredOnly.value,
            }),
        );
    };

    const unsubscribe = useUnsubscribeMode({
        groupId: options.groupId,
        channelGroups: () => props.channelGroupMap,
        onRemoved: (channelIds) => {
            const gone = new Set(channelIds);
            const kept = items.filter((v) => !gone.has(v.channel.id));
            items.splice(0, items.length, ...kept);
        },
    });

    // Infinite scroll

    // A plain variable: setSentinel is a template ref, set before onMounted.
    let sentinel: HTMLElement | null = null;

    const setSentinel = (el: unknown) => {
        sentinel = el as HTMLElement | null;
    };

    const sentinelNear = () =>
        sentinel !== null &&
        sentinel.getBoundingClientRect().top < window.innerHeight + PRELOAD_PX;

    const loadMore = async () => {
        if (loadingMore.value || refetching.value || !nextUrl.value) {
            return;
        }

        const key = feedKey.value;
        const url = nextUrl.value;
        // The feed can switch or refetch while a page is in flight.
        const stale = () => key !== feedKey.value || url !== nextUrl.value;
        loadingMore.value = true;

        try {
            const response = await fetch(url, {
                headers: {
                    'X-Inertia': 'true',
                    'X-Inertia-Version': String(page.version ?? ''),
                    'X-Inertia-Partial-Component': options.component,
                    'X-Inertia-Partial-Data': 'videos',
                    Accept: 'text/html, application/xhtml+xml',
                },
            });
            const data = response.ok
                ? ((await response.json())?.props?.videos as
                      | CursorPaginator<FeedVideo>
                      | undefined)
                : undefined;

            if (stale()) {
                return;
            }

            if (!data) {
                loadFailed.value = true;

                return;
            }

            const have = new Set(items.map((v) => v.youtube_video_id));
            items.push(
                ...data.data.filter((v) => !have.has(v.youtube_video_id)),
            );
            nextUrl.value = data.next_page_url;
        } catch {
            if (!stale()) {
                loadFailed.value = true;
            }
        } finally {
            if (key === feedKey.value) {
                loadingMore.value = false;
            }
        }
    };

    const retry = () => {
        loadFailed.value = false;
        loadMore();
    };

    // Load until MIN_VISIBLE cards pass the filters and the window is full,
    // or the cursor ends. A failed page stops it until the user retries.
    const fill = () => {
        if (
            !loadFailed.value &&
            (visible.value.length < MIN_VISIBLE || sentinelNear())
        ) {
            loadMore();
        }
    };

    let observer: IntersectionObserver | null = null;

    onMounted(() => {
        watch(
            [() => visible.value.length, nextUrl, loadingMore, refetching],
            fill,
            { immediate: true, flush: 'post' },
        );

        observer = new IntersectionObserver(fill, {
            rootMargin: `${PRELOAD_PX}px 0px`,
        });

        if (sentinel) {
            observer.observe(sentinel);
        }

        window.addEventListener('scroll', onFeedScroll, { passive: true });
    });

    onUnmounted(() => {
        observer?.disconnect();
        clearTimeout(statsTimer);
        endFeedScroll();
        window.removeEventListener('scroll', onFeedScroll);
    });

    watch(feedKey, () => clearTimeout(statsTimer));

    return reactive({
        items,
        feedKey,
        loading,
        loadingMore,
        loadFailed,
        buckets,
        setSentinel,
        retry,
        refetch,
        capOn,
        showWatched,
        starredOnly,
        toggleCap,
        toggleShowWatched,
        toggleStarredOnly,
        toggleWatched,
        markWatched,
        toggleStar,
        hide,
        unsubscribe,
    });
}

export type VideoFeed = ReturnType<typeof useVideoFeed>;

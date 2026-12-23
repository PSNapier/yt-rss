<script setup lang="ts">
import { VideoCameraIcon } from '@heroicons/vue/24/outline';
import { Head } from '@inertiajs/vue3';
import FeedPage from '@/components/FeedPage.vue';
import type { FeedStats } from '@/components/FeedStatsCard.vue';
import type { ChannelGroupMap } from '@/composables/useUnsubscribeMode';
import { useVideoFeed } from '@/composables/useVideoFeed';
import type { CursorPaginator, FeedVideo } from '@/types';

const props = defineProps<{
    videos?: CursorPaginator<FeedVideo>;
    stats?: FeedStats;
    capEnabled?: boolean;
    channelGroupMap?: ChannelGroupMap;
    showWatched?: boolean;
    starredOnly?: boolean;
}>();

const feed = useVideoFeed(props, {
    cacheKey: () => 'all',
    component: 'Videos/Feed',
});
</script>

<template>
    <Head title="All Videos" />

    <FeedPage
        :feed="feed"
        title="All Videos"
        :icon="VideoCameraIcon"
        :stats="stats"
        :channel-group-map="channelGroupMap"
        empty-hint="Add channels to a group and their uploads show up here."
    />
</template>

<script setup lang="ts">
import { Head } from '@inertiajs/vue3';
import FeedPage from '@/components/FeedPage.vue';
import type { FeedStats } from '@/components/FeedStatsCard.vue';
import type { ChannelGroupMap } from '@/composables/useUnsubscribeMode';
import { useVideoFeed } from '@/composables/useVideoFeed';
import { resolveGroupColor } from '@/lib/groupColors';
import { resolveGroupIcon } from '@/lib/groupIcons';
import subscriptions from '@/routes/subscriptions';
import type { CursorPaginator, FeedVideo } from '@/types';

const props = defineProps<{
    group: {
        id: number;
        name: string;
        slug: string;
        icon: string | null;
        color: string | null;
    };
    videos?: CursorPaginator<FeedVideo>;
    stats?: FeedStats;
    capEnabled?: boolean;
    channelGroupMap?: ChannelGroupMap;
    showWatched?: boolean;
    starredOnly?: boolean;
}>();

const feed = useVideoFeed(props, {
    cacheKey: () => `group:${props.group.id}`,
    component: 'Groups/Show',
    groupId: () => props.group.id,
});
</script>

<template>
    <Head :title="group.name" />

    <FeedPage
        :feed="feed"
        :title="group.name"
        :icon="resolveGroupIcon(group.icon, group.name)"
        :icon-color="resolveGroupColor(group.color)?.icon"
        :stats="stats"
        :channel-group-map="channelGroupMap"
        :group="{ id: group.id, name: group.name }"
        :manage-url="`${subscriptions.index().url}#subscription-group-${group.id}`"
        empty-hint="Add channels to this group and their uploads show up here."
    />
</template>

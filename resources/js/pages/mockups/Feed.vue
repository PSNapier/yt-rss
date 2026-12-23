<script setup lang="ts">
import { Head, usePage } from '@inertiajs/vue3';
import { computed } from 'vue';
import type { FeedStats } from '@/components/FeedStatsCard.vue';
import FeedA from '@/components/mockups/a/FeedA.vue';
import FeedB from '@/components/mockups/b/FeedB.vue';
import FeedC from '@/components/mockups/c/FeedC.vue';
import FeedD from '@/components/mockups/d/FeedD.vue';
import MockupRoot from '@/components/mockups/MockupRoot.vue';
import TweaksPanel from '@/components/mockups/TweaksPanel.vue';
import type {
    CursorPaginator,
    MockVideo,
} from '@/components/mockups/useMockupFeed';
import { useTweaks } from '@/components/mockups/useTweaks';
import type { WatchEntry } from '@/components/mockups/useWatchStats';
import type { Axis, Tweaks } from '@/components/mockups/useTweaks';
import '@/components/mockups/mockups.css';
import type { ChannelGroupMap } from '@/composables/useUnsubscribeMode';
import AppLayout from '@/layouts/AppLayout.vue';
import VideosFeed from '@/pages/Videos/Feed.vue';

defineOptions({ layout: MockupRoot });

const props = defineProps<{
    videos?: CursorPaginator<MockVideo>;
    stats?: FeedStats;
    capEnabled?: boolean;
    channelGroupMap?: ChannelGroupMap;
    showWatched?: boolean;
    starredOnly?: boolean;
    watchLog?: WatchEntry[];
}>();

// The production page takes its own props only.
const originalProps = computed(() => {
    const { watchLog: _log, ...rest } = props;

    return rest;
});

const page = usePage();
const { state, set } = useTweaks(page.url.split('?')[1] ?? '');

const onSet = (key: Axis, value: string) =>
    set(key, value as Tweaks[typeof key]);

const fonts =
    'https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,400..900&family=Archivo+Black&family=Hanken+Grotesk:wght@400..700&family=IBM+Plex+Mono:wght@400;500;600&family=IBM+Plex+Sans:wght@400..700&family=Newsreader:opsz,wght@6..72,400..700&display=swap';
</script>

<template>
    <Head title="Feed mockups">
        <link head-key="mk-fonts" rel="stylesheet" :href="fonts" />
    </Head>

    <div
        class="mk"
        :data-dir="state.v"
        :data-color="state.color"
        :data-type="state.type"
        :data-motion="state.motion"
        :data-density="state.density"
        :data-shape="state.shape"
        :data-thumb="state.thumb"
    >
        <AppLayout v-if="state.v === 'original'">
            <VideosFeed v-bind="originalProps" />
        </AppLayout>
        <FeedA
            v-else-if="state.v === 'a'"
            :feed-props="props"
            :stats-mode="state.stats"
            :guide-mode="state.guide"
        />
        <FeedB v-else-if="state.v === 'b'" :feed-props="props" />
        <FeedC v-else-if="state.v === 'c'" :feed-props="props" />
        <FeedD v-else :feed-props="props" />

        <TweaksPanel :state="state" @set="onSet" />
    </div>
</template>

<script setup lang="ts">
import { BoltIcon } from '@heroicons/vue/24/outline';
import { Head, router } from '@inertiajs/vue3';
import { ref, watch } from 'vue';
import FeedPage from '@/components/FeedPage.vue';
import type { FeedStats } from '@/components/FeedStatsCard.vue';
import ShortVideoCard from '@/components/ShortVideoCard.vue';
import type { ChannelGroupMap } from '@/composables/useUnsubscribeMode';
import { useVideoFeed } from '@/composables/useVideoFeed';
import { resolveGroupIcon } from '@/lib/groupIcons';
import shorts from '@/routes/shorts';
import type { CursorPaginator, FeedVideo } from '@/types';

interface Category {
    id: number;
    name: string;
    icon: string | null;
    hidden: boolean;
}

const props = defineProps<{
    videos?: CursorPaginator<FeedVideo>;
    stats?: FeedStats;
    categories?: Category[];
    capEnabled?: boolean;
    channelGroupMap?: ChannelGroupMap;
}>();

const feed = useVideoFeed(props, {
    cacheKey: () => 'shorts',
    component: 'Videos/Shorts',
    savePreferences: false,
});

// The hidden set is server state: the query does the filtering, so a chip
// refetches instead of hiding rows the paginator already skipped.
const hiddenIds = ref<number[]>([]);

watch(
    () => props.categories,
    (categories) => {
        if (categories) {
            hiddenIds.value = categories
                .filter((c) => c.hidden)
                .map((c) => c.id);
        }
    },
    { immediate: true },
);

const isVisible = (category: Category) =>
    !hiddenIds.value.includes(category.id);

const toggleCategory = (category: Category) => {
    hiddenIds.value = isVisible(category)
        ? [...hiddenIds.value, category.id]
        : hiddenIds.value.filter((id) => id !== category.id);

    router.post(
        shorts.categories().url,
        { hidden_group_ids: hiddenIds.value },
        {
            preserveScroll: true,
            preserveState: true,
            onSuccess: feed.refetch,
        },
    );
};
</script>

<template>
    <Head title="Shorts" />

    <FeedPage
        :feed="feed"
        title="Shorts"
        :icon="BoltIcon"
        :stats="stats"
        :channel-group-map="channelGroupMap"
        shorts
        empty-hint="Shorts from your channels show up here."
    >
        <template #filters>
            <div
                v-if="categories?.length"
                class="mb-8 flex flex-wrap gap-2"
                role="group"
                aria-label="Categories"
            >
                <button
                    v-for="category in categories"
                    :key="category.id"
                    type="button"
                    class="flex h-9 items-center gap-2 rounded-lg border px-3 text-sm font-medium transition-colors hover:border-border-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring active:bg-border-strong"
                    :class="
                        isVisible(category)
                            ? 'border-transparent bg-muted text-foreground'
                            : 'border-dashed border-border-strong text-muted-foreground'
                    "
                    :aria-pressed="isVisible(category)"
                    :title="
                        isVisible(category)
                            ? `Hide ${category.name}`
                            : `Show ${category.name}`
                    "
                    @click="toggleCategory(category)"
                >
                    <component
                        :is="resolveGroupIcon(category.icon, category.name)"
                        class="size-4"
                        aria-hidden="true"
                    />
                    {{ category.name }}
                </button>
            </div>
        </template>

        <template #card="{ video, selected }">
            <ShortVideoCard
                :video="video"
                :selectable="feed.unsubscribe.active"
                :selected="selected"
                @select="feed.unsubscribe.toggleChannel(video.channel)"
                @card-click="feed.markWatched(video)"
                @toggle-watched="feed.toggleWatched(video)"
            />
        </template>
    </FeedPage>
</template>

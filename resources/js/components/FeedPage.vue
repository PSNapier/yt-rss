<script setup lang="ts">
import {
    EyeIcon,
    EyeSlashIcon,
    FunnelIcon,
    StarIcon,
    UserMinusIcon,
    WrenchIcon,
} from '@heroicons/vue/24/outline';
import type { Component } from 'vue';
import {
    computed,
    nextTick,
    onMounted,
    onUnmounted,
    ref,
    useSlots,
    watch,
} from 'vue';
import AppBar from '@/components/AppBar.vue';
import BarButton from '@/components/BarButton.vue';
import FeedGridSkeleton from '@/components/FeedGridSkeleton.vue';
import FeedStatsCard from '@/components/FeedStatsCard.vue';
import type { FeedStats } from '@/components/FeedStatsCard.vue';
import UnsubscribeActionBar from '@/components/UnsubscribeActionBar.vue';
import UnsubscribeConfirmDialog from '@/components/UnsubscribeConfirmDialog.vue';
import VideoCard from '@/components/VideoCard.vue';
import type {
    ChannelGroupMap,
    ChannelGroupRef,
} from '@/composables/useUnsubscribeMode';
import type { VideoFeed } from '@/composables/useVideoFeed';

const props = defineProps<{
    feed: VideoFeed;
    title: string;
    icon: Component;
    iconColor?: string;
    stats?: FeedStats;
    channelGroupMap?: ChannelGroupMap;
    /** The group this feed shows, for the unsubscribe dialog. */
    group?: ChannelGroupRef;
    manageUrl?: string;
    /** Shorts: tall cards from the `card` slot, and no starred filter. */
    shorts?: boolean;
    emptyHint: string;
}>();

const slots = useSlots();
const one = computed(() => (props.shorts ? 'Short' : 'video'));
const many = computed(() => (props.shorts ? 'Shorts' : 'videos'));

// The section under the bar is named in it, so section heads can scroll away
// with the grid.
const root = ref<HTMLElement | null>(null);
const currentId = ref<string | null>(null);
const current = computed(
    () =>
        props.feed.buckets.find((b) => b.id === currentId.value) ??
        props.feed.buckets[0],
);
let observer: IntersectionObserver | null = null;

const observeSections = () => {
    observer?.disconnect();
    observer = new IntersectionObserver(
        (entries) => {
            for (const entry of entries) {
                if (entry.isIntersecting) {
                    currentId.value = (
                        entry.target as HTMLElement
                    ).dataset.section!;
                }
            }
        },
        { rootMargin: '-64px 0px -85% 0px' },
    );
    root.value
        ?.querySelectorAll('[data-section]')
        .forEach((el) => observer!.observe(el));
};

const mounted = ref(false);

onMounted(() => {
    mounted.value = true;
    observeSections();
});
onUnmounted(() => observer?.disconnect());
watch(
    () =>
        [props.feed.feedKey, ...props.feed.buckets.map((b) => b.id)].join(' '),
    () => nextTick(observeSections),
);
</script>

<template>
    <AppBar>
        <component
            :is="icon"
            class="feed-icon"
            :style="{ color: iconColor }"
            aria-hidden="true"
        />
        <div class="feed-name">
            <h1 :title="title">{{ title }}</h1>
            <p v-if="current">{{ current.label }}</p>
        </div>
        <div class="feed-tools" role="toolbar" aria-label="Feed filters">
            <BarButton
                :icon="FunnelIcon"
                :pressed="feed.capOn"
                :tooltip="
                    feed.capOn
                        ? `Showing latest unwatched ${one} per channel. Click to show all ${many}`
                        : `Showing all ${many}. Click to show only the latest unwatched per channel`
                "
                @click="feed.toggleCap"
            />
            <BarButton
                v-if="!shorts"
                :icon="StarIcon"
                :pressed="feed.starredOnly"
                :tooltip="
                    feed.starredOnly
                        ? 'Showing starred channels only. Click to show all channels'
                        : 'Showing all channels. Click to show starred channels only'
                "
                @click="feed.toggleStarredOnly"
            />
            <BarButton
                :icon="feed.showWatched ? EyeIcon : EyeSlashIcon"
                :pressed="feed.showWatched"
                :tooltip="
                    feed.showWatched
                        ? `Watched ${many} visible (dimmed). Click to hide them`
                        : `Watched ${many} hidden. Click to show them`
                "
                @click="feed.toggleShowWatched"
            />
            <span class="feed-tools-rule" aria-hidden="true" />
            <BarButton
                :icon="UserMinusIcon"
                :pressed="feed.unsubscribe.active"
                danger
                :tooltip="
                    feed.unsubscribe.active
                        ? 'Unsubscribe mode on. Click to turn it off'
                        : `Unsubscribe mode. Click ${many} to select channels to remove`
                "
                @click="feed.unsubscribe.toggleMode"
            />
            <BarButton
                v-if="manageUrl"
                :icon="WrenchIcon"
                tooltip="Manage channels"
                :href="manageUrl"
            />
        </div>
    </AppBar>

    <div ref="root" class="feed-body">
        <FeedStatsCard :stats="stats" />
        <slot name="filters" />

        <FeedGridSkeleton v-if="feed.loading" :shorts="shorts" />

        <div v-else-if="feed.items.length === 0" class="feed-empty">
            <h2>No {{ many }} yet</h2>
            <p>{{ emptyHint }}</p>
        </div>

        <div
            v-else-if="feed.buckets.length === 0 && !feed.loadingMore"
            class="feed-empty"
        >
            <h2>Nothing matches these filters</h2>
            <p>
                Every loaded {{ one }} is watched{{
                    shorts ? '' : ' or from a channel without a star'
                }}. Change the filters in the top bar to see more.
            </p>
        </div>

        <section
            v-for="(bucket, section) in feed.buckets"
            :key="`${feed.feedKey} ${bucket.id}`"
            class="feed-section"
            :data-section="bucket.id"
        >
            <div class="feed-section-head">
                <h2>{{ bucket.label }}</h2>
                <span
                    >{{ bucket.items.length }}
                    {{ bucket.items.length === 1 ? one : many }}</span
                >
            </div>
            <TransitionGroup
                tag="div"
                name="feed-card"
                class="feed-grid feed-cards"
                :class="{ 'feed-grid-shorts': shorts }"
            >
                <div
                    v-for="(video, index) in bucket.items"
                    :key="video.youtube_video_id"
                >
                    <slot
                        v-if="slots.card"
                        name="card"
                        :video="video"
                        :selected="
                            feed.unsubscribe.isSelected(video.channel.id)
                        "
                    />
                    <VideoCard
                        v-else
                        :video="video"
                        :eager="section === 0 && index < 6"
                        :selectable="feed.unsubscribe.active"
                        :selected="
                            feed.unsubscribe.isSelected(video.channel.id)
                        "
                        @open="feed.markWatched(video)"
                        @select="feed.unsubscribe.toggleChannel(video.channel)"
                        @toggle-watched="feed.toggleWatched(video)"
                        @toggle-star="feed.toggleStar(video)"
                        @hide="feed.hide(video)"
                    />
                </div>
            </TransitionGroup>
        </section>

        <div :ref="feed.setSentinel" class="h-10" />
        <FeedGridSkeleton
            v-if="feed.loadingMore"
            :count="shorts ? 8 : 5"
            :shorts="shorts"
        />
        <p v-if="feed.loadFailed" class="feed-failed" role="alert">
            More {{ many }} did not load.
            <button type="button" @click="feed.retry">Try again</button>
        </p>
    </div>

    <!-- On the body: a transform on the page while the sidebar slides would
         otherwise drag anything fixed inside it. After mount, because server
         rendering leaves teleports out of the page. -->
    <Teleport v-if="mounted" to="body">
        <Transition name="action-bar">
            <UnsubscribeActionBar
                v-if="feed.unsubscribe.active"
                :count="feed.unsubscribe.count"
                @clear="feed.unsubscribe.clear"
                @remove="feed.unsubscribe.openDialog"
                @exit="feed.unsubscribe.exit"
            />
        </Transition>
    </Teleport>

    <UnsubscribeConfirmDialog
        :open="feed.unsubscribe.dialogOpen"
        :channels="feed.unsubscribe.selectedChannels"
        :channel-groups="channelGroupMap"
        :group="group"
        :processing="feed.unsubscribe.processing"
        @update:open="feed.unsubscribe.setDialogOpen"
        @deselect="feed.unsubscribe.deselect"
        @confirm="feed.unsubscribe.confirm"
    />
</template>

<style scoped>
.feed-icon {
    width: 1.375rem;
    height: 1.375rem;
    flex: none;
    margin-right: 0.375rem;
    color: var(--cherry);
}

.feed-name {
    min-width: 0;
    flex: 1;
}

.feed-name h1 {
    overflow: hidden;
    font-size: 1rem;
    font-weight: 650;
    line-height: 1.25;
    letter-spacing: -0.01em;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.feed-name p {
    overflow: hidden;
    color: var(--muted-foreground);
    font-size: 0.75rem;
    line-height: 1.3;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.feed-tools {
    display: flex;
    flex: none;
    align-items: center;
    gap: 0.125rem;
}

.feed-tools-rule {
    display: none;
    width: 1px;
    height: 1.5rem;
    margin: 0 0.25rem;
    background: var(--border-strong);
}

/* The smallest phones: the name keeps the icon's room. */
@media (max-width: 22.49rem) {
    .feed-icon {
        display: none;
    }
}

@media (min-width: 48rem) {
    .feed-name {
        display: flex;
        align-items: baseline;
        gap: 0.75rem;
    }

    .feed-name h1 {
        font-size: 1.125rem;
    }

    .feed-name p {
        flex: none;
        font-size: 0.875rem;
    }

    .feed-tools {
        gap: 0.375rem;
    }

    .feed-tools-rule {
        display: block;
    }
}

.feed-body {
    max-width: 120rem;
    margin: 0 auto;
    padding: 0 1rem 6rem;
}

@media (min-width: 48rem) {
    .feed-body {
        padding: 0 1.5rem 6rem;
    }
}

.feed-section + .feed-section {
    margin-top: 3rem;
}

.feed-section-head {
    display: flex;
    align-items: baseline;
    gap: 0.75rem;
    margin-bottom: 1rem;
}

.feed-section-head h2 {
    font-size: 1.25rem;
    font-weight: 650;
    letter-spacing: -0.02em;
}

.feed-section-head span {
    color: var(--subtle-foreground);
    font-size: 0.875rem;
    font-variant-numeric: tabular-nums;
}

.feed-empty {
    display: flex;
    max-width: 32rem;
    flex-direction: column;
    gap: 0.5rem;
    padding: 2rem 0;
}

.feed-empty h2 {
    font-size: 1.25rem;
    font-weight: 650;
}

.feed-empty p,
.feed-failed {
    color: var(--muted-foreground);
}

.feed-failed button {
    margin-left: 0.25rem;
    color: var(--foreground);
    font-weight: 600;
    text-decoration: underline;
    text-underline-offset: 0.2em;
}

.feed-failed button:focus-visible {
    outline: 2px solid var(--ring);
    outline-offset: 2px;
}

/* New cards rise in, a beat apart. No forwards fill, so the grid can still
   move them later. */
.feed-cards > * {
    min-width: 0;
    animation: feed-rise var(--duration-long) var(--ease-enter) backwards;
}

.feed-cards > :nth-child(2) {
    animation-delay: var(--stagger);
}

.feed-cards > :nth-child(3) {
    animation-delay: calc(var(--stagger) * 2);
}

.feed-cards > :nth-child(4) {
    animation-delay: calc(var(--stagger) * 3);
}

.feed-cards > :nth-child(5) {
    animation-delay: calc(var(--stagger) * 4);
}

.feed-cards > :nth-child(n + 6) {
    animation-delay: calc(var(--stagger) * 5);
}

@keyframes feed-rise {
    from {
        opacity: 0;
        transform: translateY(10px);
    }
}

.feed-card-leave-active {
    transition:
        opacity var(--duration-short) var(--ease-exit),
        transform var(--duration-short) var(--ease-exit);
}

.feed-card-leave-to {
    opacity: 0;
    transform: scale(0.96);
}

.feed-card-move {
    transition: transform var(--duration-long) var(--ease-enter);
}

@media (prefers-reduced-motion: reduce) {
    .feed-cards > * {
        animation: none;
    }

    .feed-card-move,
    .feed-card-leave-active {
        transition: none;
    }
}
</style>

<script setup lang="ts">
import {
    CheckIcon,
    EyeIcon,
    NoSymbolIcon,
    StarIcon,
} from '@heroicons/vue/24/outline';
import {
    CheckCircleIcon as CheckSolid,
    StarIcon as StarSolid,
} from '@heroicons/vue/24/solid';
import { computed } from 'vue';
import MockThumb from '../MockThumb.vue';
import { videoUrl } from '../useMockupFeed';
import type { MockFeed, MockVideo } from '../useMockupFeed';
import { relativeAge } from '@/lib/relativeAge';

const props = defineProps<{
    video: MockVideo;
    feed: MockFeed;
}>();

const watched = computed(() => props.video.user_state === 'watched');
const fav = computed(() => props.feed.isFavourite(props.video));
const selected = computed(() =>
    props.feed.unsubSelected.has(props.video.channel.id),
);
const age = computed(() => relativeAge(props.video.published_at));

const onOpen = (event: MouseEvent) => {
    if (props.feed.unsubActive.value) {
        event.preventDefault();
        props.feed.toggleUnsubChannel(props.video);

        return;
    }

    // Local only: opening marks it watched, like production, without a POST.
    if (!watched.value) {
        props.feed.toggleWatched(props.video);
    }
};
</script>

<template>
    <article
        class="a-card mk-card"
        :data-watched="watched || undefined"
        :data-fav="fav || undefined"
        :data-selected="selected || undefined"
    >
        <MockThumb :src="video.thumbnail_url" :alt="''" class="a-thumb">
            <span v-if="watched" class="a-progress" aria-hidden="true" />
            <span v-if="selected" class="a-check" aria-hidden="true">
                <CheckIcon class="size-4" />
            </span>
        </MockThumb>

        <div class="a-meta">
            <span class="a-avatar" aria-hidden="true">{{
                video.channel.name[0]
            }}</span>
            <div class="min-w-0 flex-1">
                <h3 class="a-title">
                    <a
                        :href="
                            feed.unsubActive.value ? undefined : videoUrl(video)
                        "
                        target="_blank"
                        rel="noopener"
                        class="a-link"
                        :role="feed.unsubActive.value ? 'button' : undefined"
                        :tabindex="feed.unsubActive.value ? 0 : undefined"
                        :aria-pressed="
                            feed.unsubActive.value ? selected : undefined
                        "
                        @click="onOpen"
                        @keydown.enter.space="
                            feed.unsubActive.value &&
                            onOpen($event as unknown as MouseEvent)
                        "
                    >
                        {{ video.title }}
                    </a>
                </h3>
                <p class="a-channel">
                    <span class="truncate">{{ video.channel.name }}</span>
                    <StarSolid
                        v-if="fav"
                        class="a-star"
                        aria-label="Starred channel"
                    />
                </p>
                <div class="a-foot">
                    <p class="a-age">
                        <time :datetime="video.published_at">{{ age }}</time>
                    </p>
                    <!-- Actions stay on the card: one tap each, no menu. -->
                    <div
                        v-if="!feed.unsubActive.value"
                        class="a-acts"
                        role="group"
                        :aria-label="`Actions for ${video.title}`"
                    >
                        <button
                            type="button"
                            class="a-act a-act-watch"
                            :aria-pressed="watched"
                            :title="
                                watched
                                    ? 'Mark as unwatched'
                                    : 'Mark as watched'
                            "
                            @click="feed.toggleWatched(video)"
                        >
                            <component
                                :is="watched ? CheckSolid : EyeIcon"
                                class="size-5"
                                aria-hidden="true"
                            />
                            <span class="sr-only">Watched</span>
                        </button>
                        <button
                            type="button"
                            class="a-act a-act-star"
                            :aria-pressed="fav"
                            :title="fav ? 'Unstar channel' : 'Star channel'"
                            @click="feed.toggleFavourite(video)"
                        >
                            <component
                                :is="fav ? StarSolid : StarIcon"
                                class="size-5"
                                aria-hidden="true"
                            />
                            <span class="sr-only">Star channel</span>
                        </button>
                        <button
                            type="button"
                            class="a-act"
                            title="Hide video"
                            @click="feed.hide(video)"
                        >
                            <NoSymbolIcon class="size-5" aria-hidden="true" />
                            <span class="sr-only">Hide video</span>
                        </button>
                    </div>
                </div>
            </div>
        </div>
    </article>
</template>

<style scoped>
.a-card {
    position: relative;
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
}

/* Hover plate: YouTube's lift, drawn behind the card so the image stays put. */
.a-card::before {
    content: '';
    position: absolute;
    inset: -0.5rem;
    z-index: -1;
    border-radius: calc(var(--mk-r-card) + 0.25rem);
    background: var(--mk-surface);
    opacity: 0;
    transform: scale(0.97);
    transition:
        opacity var(--mk-dur-short) var(--mk-ease-out),
        transform var(--mk-dur-short) var(--mk-ease-out);
}

.a-card:hover::before,
.a-card:focus-within::before {
    opacity: 1;
    transform: scale(1);
}

.a-thumb {
    aspect-ratio: 16 / 9;
}

.a-card[data-watched] .a-thumb > img {
    opacity: 0.7;
}

/* Watched reads from the resume bar alone, as on YouTube. The title steps
   back one ink level so unwatched titles lead the scan. */
.a-card[data-watched] .a-title {
    color: var(--mk-ink-2);
}

.a-card[data-fav] .a-thumb {
    box-shadow: 0 0 0 2px var(--mk-fav);
}

.a-card[data-selected] .a-thumb {
    box-shadow:
        0 0 0 2px var(--mk-bg),
        0 0 0 4px var(--mk-signal);
}

.mk[data-color='anaglyph'] .a-card:hover .a-thumb {
    box-shadow:
        -3px 0 0 var(--mk-ana-r),
        3px 0 0 var(--mk-ana-b);
}

/* The resume bar: YouTube's red line under a watched thumbnail. */
.a-progress {
    position: absolute;
    right: 0;
    bottom: 0;
    left: 0;
    z-index: 2;
    height: 4px;
    background: var(--mk-signal);
    transform-origin: left;
    animation: a-fill var(--mk-dur-long) var(--mk-ease-out) both;
}

@keyframes a-fill {
    from {
        transform: scaleX(0);
    }
}

.a-check {
    position: absolute;
    top: 0.5rem;
    left: 0.5rem;
    z-index: 2;
    display: flex;
    padding: 0.25rem;
    border-radius: 999px;
    background: var(--mk-signal);
    color: var(--mk-signal-ink);
}

.a-meta {
    display: flex;
    align-items: flex-start;
    gap: 0.75rem;
}

.a-avatar {
    display: flex;
    flex: none;
    align-items: center;
    justify-content: center;
    width: 2.25rem;
    height: 2.25rem;
    border-radius: 999px;
    background: var(--mk-surface-2);
    color: var(--mk-ink);
    font-size: 0.875rem;
    font-weight: 650;
}

.a-card[data-fav] .a-avatar {
    box-shadow: inset 0 0 0 2px var(--mk-fav);
}

.a-title {
    display: -webkit-box;
    overflow: hidden;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
    margin-bottom: 0.25rem;
    font-family: var(--mk-font-display);
    font-size: 1rem;
    font-weight: 600;
    line-height: 1.375;
    letter-spacing: -0.01em;
    overflow-wrap: break-word;
    min-width: 0;
}

/* Stretched link: the whole card is the hit area, the menu sits above it. */
.a-link::after {
    content: '';
    position: absolute;
    inset: 0;
    z-index: 1;
}

.a-link:focus-visible {
    outline: none;
}

.a-link:focus-visible::after {
    border-radius: var(--mk-r-card);
    outline: 2px solid var(--mk-focus);
    outline-offset: 0.5rem;
}

.a-channel,
.a-age {
    display: flex;
    align-items: center;
    gap: 0.25rem;
    color: var(--mk-ink-2);
    font-size: 0.875rem;
    line-height: 1.4;
}

.a-age {
    color: var(--mk-ink-3);
}

.a-star {
    width: 0.875rem;
    height: 0.875rem;
    flex: none;
    color: var(--mk-fav);
}

.a-foot {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem;
}

.a-acts {
    position: relative;
    z-index: 2;
    display: flex;
    /* Buttons keep their full hit area without pushing the age line down. */
    margin: -0.5rem -0.375rem -0.5rem 0;
}

.a-act {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 2.25rem;
    height: 2.25rem;
    border-radius: 999px;
    color: var(--mk-ink-3);
    transition:
        background-color var(--mk-dur-micro) var(--mk-ease-out),
        color var(--mk-dur-micro) var(--mk-ease-out);
}

/* Touch: full 44px targets, always at full strength. */
@media (pointer: coarse) {
    .a-act {
        width: 2.75rem;
        height: 2.75rem;
        color: var(--mk-ink-2);
    }
}

.a-card:hover .a-act {
    color: var(--mk-ink-2);
}

.a-act:hover {
    background: var(--mk-surface-2);
    color: var(--mk-ink);
}

.a-act:active svg {
    transform: scale(0.85);
}

.a-act-watch[aria-pressed='true'] {
    color: var(--mk-signal);
}

.a-act-star[aria-pressed='true'] {
    color: var(--mk-fav);
}

/* The press that feeds the stats gets a small pop. */
.a-act[aria-pressed='true'] svg {
    animation: a-pop var(--mk-dur-long) var(--mk-ease-out);
}

@keyframes a-pop {
    40% {
        transform: scale(1.3);
    }
}
</style>

<style scoped>
/* Compact density: five or six columns leave no room for the avatar, so the
   title takes its width, the way YouTube drops avatars in dense shelves. */
.mk[data-density='compact'] .a-avatar {
    display: none;
}

.mk[data-density='compact'] .a-meta {
    gap: 0.25rem;
}

.mk[data-density='compact'] .a-title {
    font-size: 0.9375rem;
}

.mk[data-density='compact'] .a-channel,
.mk[data-density='compact'] .a-age {
    font-size: 0.8125rem;
}
</style>

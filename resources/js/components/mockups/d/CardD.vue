<script setup lang="ts">
import {
    EyeIcon,
    EyeSlashIcon,
    NoSymbolIcon,
    StarIcon,
} from '@heroicons/vue/24/outline';
import { CheckIcon, StarIcon as StarSolid } from '@heroicons/vue/24/solid';
import { computed } from 'vue';
import MockThumb from '../MockThumb.vue';
import { videoUrl } from '../useMockupFeed';
import type { MockFeed, MockVideo } from '../useMockupFeed';
import { relativeAge } from '@/lib/relativeAge';

const props = defineProps<{ video: MockVideo; feed: MockFeed }>();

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

    if (!watched.value) {
        props.feed.toggleWatched(props.video);
    }
};
</script>

<template>
    <article
        class="d-card mk-card"
        :data-watched="watched || undefined"
        :data-fav="fav || undefined"
        :data-selected="selected || undefined"
    >
        <MockThumb :src="video.thumbnail_url" alt="" class="d-thumb">
            <span v-if="watched" class="d-band">Watched</span>
            <span v-if="selected" class="d-sel" aria-hidden="true">
                <CheckIcon class="size-5" />
            </span>
        </MockThumb>
        <div class="d-body">
            <h3 class="d-title">
                <a
                    :href="feed.unsubActive.value ? undefined : videoUrl(video)"
                    target="_blank"
                    rel="noopener"
                    class="d-link"
                    :role="feed.unsubActive.value ? 'button' : undefined"
                    :tabindex="feed.unsubActive.value ? 0 : undefined"
                    :aria-pressed="
                        feed.unsubActive.value ? selected : undefined
                    "
                    @click="onOpen"
                    >{{ video.title }}</a
                >
            </h3>
            <div class="d-row">
                <span class="d-chan">
                    <StarSolid
                        v-if="fav"
                        class="size-3.5"
                        aria-label="Starred channel"
                    />
                    <span class="truncate">{{ video.channel.name }}</span>
                </span>
                <time :datetime="video.published_at" class="d-age">{{
                    age
                }}</time>
            </div>
            <div v-if="!feed.unsubActive.value" class="d-acts">
                <button
                    type="button"
                    :aria-label="
                        watched ? 'Mark as unwatched' : 'Mark as watched'
                    "
                    :aria-pressed="watched"
                    @click="feed.toggleWatched(video)"
                >
                    <component
                        :is="watched ? EyeSlashIcon : EyeIcon"
                        class="size-5"
                        aria-hidden="true"
                    />
                </button>
                <button
                    type="button"
                    :aria-label="fav ? 'Unstar channel' : 'Star channel'"
                    :aria-pressed="fav"
                    @click="feed.toggleFavourite(video)"
                >
                    <component
                        :is="fav ? StarSolid : StarIcon"
                        class="size-5"
                        aria-hidden="true"
                    />
                </button>
                <button
                    type="button"
                    aria-label="Hide video"
                    @click="feed.hide(video)"
                >
                    <NoSymbolIcon class="size-5" aria-hidden="true" />
                </button>
            </div>
        </div>
    </article>
</template>

<style scoped>
.d-card {
    --d-b: 3px;
    --d-off: 6px;
    position: relative;
    display: flex;
    flex-direction: column;
    border: var(--d-b) solid var(--mk-line);
    border-radius: var(--mk-r-card);
    background: var(--mk-surface);
    box-shadow: var(--d-off) var(--d-off) 0 var(--mk-shadow);
    transition:
        transform var(--mk-dur-short) var(--mk-ease-out),
        box-shadow var(--mk-dur-short) var(--mk-ease-out);
}

.d-card:hover,
.d-card:focus-within {
    transform: translate(-3px, -3px);
    box-shadow: calc(var(--d-off) + 3px) calc(var(--d-off) + 3px) 0
        var(--mk-shadow);
}

.d-card:has(.d-link:active) {
    transform: translate(var(--d-off), var(--d-off));
    box-shadow: 0 0 0 var(--mk-shadow);
    transition-duration: var(--mk-dur-micro);
}

.d-card[data-fav] {
    background: var(--mk-fav);
    color: var(--mk-block-ink);
}

.d-card[data-selected] {
    outline: var(--d-b) solid var(--mk-signal);
    outline-offset: 4px;
}

.mk[data-color='anaglyph'] .d-card:hover {
    box-shadow:
        calc(var(--d-off) + 3px) calc(var(--d-off) + 3px) 0 var(--mk-ana-b),
        calc(-1 * var(--d-off)) calc(var(--d-off) + 3px) 0 var(--mk-ana-r);
}

.d-thumb {
    aspect-ratio: 16 / 9;
    border-bottom: var(--d-b) solid var(--mk-line);
    border-radius: calc(var(--mk-r-card) - var(--d-b))
        calc(var(--mk-r-card) - var(--d-b)) 0 0;
}

.d-card[data-watched] .d-thumb :deep(img) {
    filter: grayscale(1) contrast(1.1);
}

.d-band {
    position: absolute;
    right: 0;
    bottom: 0;
    left: 0;
    z-index: 2;
    padding: 0.25rem 0.625rem;
    border-top: var(--d-b) solid var(--mk-line);
    background: var(--mk-signal);
    color: var(--mk-signal-ink);
    font-family: var(--mk-font-display);
    font-size: 0.9375rem;
}

.d-sel {
    position: absolute;
    top: 0.5rem;
    left: 0.5rem;
    z-index: 2;
    display: flex;
    padding: 0.25rem;
    border: var(--d-b) solid var(--mk-line);
    background: var(--mk-signal);
    color: var(--mk-signal-ink);
}

.d-body {
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: 0.625rem;
    padding: 0.75rem 0.875rem 0.875rem;
}

.d-title {
    display: -webkit-box;
    overflow: hidden;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
    font-family: var(--mk-font-display);
    font-size: 1.125rem;
    line-height: 1.2;
    overflow-wrap: break-word;
    min-width: 0;
}

.d-link::after {
    content: '';
    position: absolute;
    inset: 0;
    z-index: 1;
}

.d-link:focus-visible {
    outline: none;
}

.d-link:focus-visible::after {
    outline: var(--d-b) solid var(--mk-focus);
    outline-offset: 6px;
}

.d-row {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    margin-top: auto;
}

.d-chan {
    display: flex;
    min-width: 0;
    align-items: center;
    gap: 0.25rem;
    padding: 0.125rem 0.5rem;
    border: 2px solid currentColor;
    font-size: 0.8125rem;
    font-weight: 700;
}

.d-age {
    margin-left: auto;
    font-size: 0.8125rem;
    font-weight: 700;
    white-space: nowrap;
}

.d-acts {
    position: absolute;
    top: 0.625rem;
    right: 0.625rem;
    z-index: 2;
    display: flex;
    gap: 0.5rem;
    opacity: 0;
    transform: translateY(4px);
    transition:
        opacity var(--mk-dur-short) var(--mk-ease-out),
        transform var(--mk-dur-short) var(--mk-ease-out);
}

/* Keys appear with the lift, so a resting grid is images and titles only. */
.d-card:hover .d-acts,
.d-card:focus-within .d-acts {
    opacity: 1;
    transform: none;
}

@media (pointer: coarse) {
    .d-acts {
        opacity: 1;
        transform: none;
    }
}

.d-acts button {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 2.5rem;
    height: 2.5rem;
    border: 2px solid var(--mk-line);
    background: var(--mk-surface);
    color: var(--mk-ink);
    box-shadow: 3px 3px 0 var(--mk-shadow);
    transition:
        transform var(--mk-dur-micro) var(--mk-ease-out),
        box-shadow var(--mk-dur-micro) var(--mk-ease-out);
}

.d-acts button:hover {
    background: var(--mk-surface-2);
}

.d-acts button:active {
    transform: translate(3px, 3px);
    box-shadow: 0 0 0 var(--mk-shadow);
}

.d-acts button[aria-pressed='true'] {
    background: var(--mk-signal);
    color: var(--mk-signal-ink);
}

@media (pointer: coarse) {
    .d-acts button {
        width: 2.75rem;
        height: 2.75rem;
    }
}
</style>

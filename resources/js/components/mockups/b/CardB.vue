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

// Publish time as a fixed-width stamp: 2026-08-23 16:00.
const stamp = computed(() => {
    const d = new Date(props.video.published_at);
    const pad = (n: number) => String(n).padStart(2, '0');

    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
});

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
        class="b-cell mk-card"
        :data-watched="watched || undefined"
        :data-fav="fav || undefined"
        :data-selected="selected || undefined"
    >
        <div class="b-frame">
            <MockThumb :src="video.thumbnail_url" alt="" class="b-thumb" />
            <span v-if="watched" class="b-flag">watched</span>
            <span class="b-chip">{{ age }}</span>
            <span v-if="selected" class="b-flag b-flag-sel">
                <CheckIcon class="size-3.5" aria-hidden="true" />
                selected
            </span>
        </div>

        <h3 class="b-title">
            <a
                :href="feed.unsubActive.value ? undefined : videoUrl(video)"
                target="_blank"
                rel="noopener"
                class="b-link"
                :role="feed.unsubActive.value ? 'button' : undefined"
                :tabindex="feed.unsubActive.value ? 0 : undefined"
                :aria-pressed="feed.unsubActive.value ? selected : undefined"
                @click="onOpen"
            >
                {{ video.title }}
            </a>
        </h3>

        <div class="b-foot">
            <span class="b-channel">
                <StarSolid
                    v-if="fav"
                    class="b-star"
                    aria-label="Starred channel"
                />
                <span class="truncate">{{ video.channel.name }}</span>
            </span>
            <div v-if="!feed.unsubActive.value" class="b-acts">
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
                        class="size-4"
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
                        class="size-4"
                        aria-hidden="true"
                    />
                </button>
                <button
                    type="button"
                    aria-label="Hide video"
                    @click="feed.hide(video)"
                >
                    <NoSymbolIcon class="size-4" aria-hidden="true" />
                </button>
            </div>
        </div>
        <p class="b-stamp">
            <time :datetime="video.published_at">{{ stamp }}</time>
            <span>{{ video.youtube_video_id }}</span>
        </p>
    </article>
</template>

<style scoped>
.b-cell {
    position: relative;
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    padding: var(--mk-gap);
    background: var(--mk-bg);
    transition: background-color var(--mk-dur-short) var(--mk-ease-out);
}

.b-cell:hover,
.b-cell:focus-within {
    background: var(--mk-surface);
}

/* Corner brackets: the target lock, drawn on hover with transform only. */
.b-cell::before,
.b-cell::after {
    content: '';
    position: absolute;
    width: 0.75rem;
    height: 0.75rem;
    border-color: var(--mk-signal-2);
    border-style: solid;
    opacity: 0;
    pointer-events: none;
    transition:
        opacity var(--mk-dur-micro) var(--mk-ease-out),
        transform var(--mk-dur-short) var(--mk-ease-out);
}

.b-cell::before {
    top: 0.25rem;
    left: 0.25rem;
    border-width: 1px 0 0 1px;
    transform: translate(-0.25rem, -0.25rem);
}

.b-cell::after {
    right: 0.25rem;
    bottom: 0.25rem;
    border-width: 0 1px 1px 0;
    transform: translate(0.25rem, 0.25rem);
}

.b-cell:hover::before,
.b-cell:hover::after,
.b-cell:focus-within::before,
.b-cell:focus-within::after {
    opacity: 1;
    transform: none;
}

.b-cell[data-selected]::before,
.b-cell[data-selected]::after {
    border-color: var(--mk-signal);
    opacity: 1;
    transform: none;
}

.b-frame {
    position: relative;
}

.b-thumb {
    aspect-ratio: 16 / 9;
}

.b-cell[data-watched] .b-thumb > img {
    opacity: 0.4;
    filter: grayscale(0.7);
}

.b-cell[data-fav] .b-thumb {
    box-shadow: inset 0 0 0 1px var(--mk-fav);
}

.b-flag {
    position: absolute;
    top: 0;
    left: 0;
    z-index: 2;
    display: flex;
    align-items: center;
    gap: 0.25rem;
    padding: 0.125rem 0.375rem;
    background: var(--mk-signal);
    color: var(--mk-signal-ink);
    font-family: var(--mk-font-mono);
    font-size: 0.6875rem;
    font-weight: 500;
}

.b-flag-sel {
    right: 0;
    left: auto;
}

.b-chip {
    position: absolute;
    right: 0.375rem;
    bottom: 0.375rem;
    z-index: 2;
    padding: 0.0625rem 0.3125rem;
    background: var(--mk-glass);
    color: var(--mk-glass-ink);
    font-family: var(--mk-font-mono);
    font-size: 0.75rem;
    font-weight: 500;
    font-variant-numeric: tabular-nums;
}

.b-stamp {
    margin-top: auto;
    padding-top: 0.5rem;
    border-top: 1px dashed var(--mk-line);
    display: flex;
    justify-content: space-between;
    gap: 0.5rem;
    color: var(--mk-ink-3);
    font-family: var(--mk-font-mono);
    font-size: 0.6875rem;
    font-variant-numeric: tabular-nums;
}

.b-stamp time {
    color: var(--mk-ink-2);
}

.b-title {
    display: -webkit-box;
    overflow: hidden;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
    min-height: 2.6em;
    margin-top: 0.125rem;
    font-family: var(--mk-font-display);
    font-size: 0.9375rem;
    font-weight: 500;
    line-height: 1.3;
    overflow-wrap: break-word;
    min-width: 0;
}

.b-link::after {
    content: '';
    position: absolute;
    inset: 0;
    z-index: 1;
}

.b-link:focus-visible {
    outline: none;
}

.b-link:focus-visible::after {
    outline: 1px solid var(--mk-focus);
    outline-offset: -1px;
}

.b-foot {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    min-height: 1.75rem;
}

.b-channel {
    display: flex;
    min-width: 0;
    flex: 1;
    align-items: center;
    gap: 0.375rem;
    color: var(--mk-ink-2);
    font-size: 0.8125rem;
}

.b-star {
    width: 0.875rem;
    height: 0.875rem;
    flex: none;
    color: var(--mk-fav);
}

.b-acts {
    position: relative;
    z-index: 2;
    display: flex;
    opacity: 0;
    transition: opacity var(--mk-dur-micro) var(--mk-ease-out);
}

.b-cell:hover .b-acts,
.b-cell:focus-within .b-acts {
    opacity: 1;
}

@media (pointer: coarse) {
    .b-acts {
        opacity: 1;
    }
}

.b-acts button {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 1.75rem;
    height: 1.75rem;
    color: var(--mk-ink-3);
    transition: color var(--mk-dur-micro) var(--mk-ease-out);
}

.b-acts button:hover {
    color: var(--mk-ink);
}

.b-acts button:active {
    transform: translateY(1px);
}

.b-acts button[aria-pressed='true'] {
    color: var(--mk-signal-2);
}

@media (pointer: coarse) {
    .b-acts button {
        width: 2.75rem;
        height: 2.75rem;
    }
}
</style>

<style scoped>
/* One column on a phone: no row to align with, so no reserved title line. */
@media (max-width: 39.99rem) {
    .b-title {
        min-height: 0;
    }
}
</style>

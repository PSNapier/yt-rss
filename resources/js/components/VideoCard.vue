<script setup lang="ts">
import {
    CheckIcon,
    EyeIcon,
    NoSymbolIcon,
    StarIcon,
} from '@heroicons/vue/24/outline';
import {
    CheckCircleIcon as CheckCircleIconSolid,
    StarIcon as StarIconSolid,
} from '@heroicons/vue/24/solid';
import { computed, ref } from 'vue';
import { openInBackgroundTab } from '@/lib/openInBackgroundTab';
import { relativeAge } from '@/lib/relativeAge';
import type { FeedVideo } from '@/types';

const props = defineProps<{
    video: FeedVideo;
    /** Unsubscribe mode: a click selects the channel instead of opening. */
    selectable?: boolean;
    selected?: boolean;
    /** On screen at load, so the image does not wait. */
    eager?: boolean;
}>();

const emit = defineEmits<{
    open: [];
    select: [];
    'toggle-watched': [];
    'toggle-star': [];
    hide: [];
}>();

const videoUrl = computed(
    () => `https://www.youtube.com/watch?v=${props.video.youtube_video_id}`,
);
const watched = computed(() => props.video.user_state === 'watched');
const starred = computed(() => props.video.channel_is_favorite);
const age = computed(() => relativeAge(props.video.published_at));

// The two colour layers are extra images, so a card only gets them once the
// pointer or focus first reaches it.
const split = ref(false);

// A plain left click opens the video in a background tab so the app keeps
// focus. Modified and middle clicks keep the browser's own behaviour.
const onClick = (event: MouseEvent) => {
    if (props.selectable) {
        event.preventDefault();
        emit('select');

        return;
    }

    if (
        event.button === 0 &&
        !event.ctrlKey &&
        !event.metaKey &&
        !event.shiftKey &&
        !event.altKey
    ) {
        event.preventDefault();
        openInBackgroundTab(videoUrl.value);
    }

    emit('open');
};

// Without an href the link is a button, so it needs its own key handling.
const onKey = (event: KeyboardEvent) => {
    if (props.selectable) {
        event.preventDefault();
        emit('select');
    }
};
</script>

<template>
    <article
        class="card"
        :data-watched="watched || undefined"
        :data-starred="starred || undefined"
        :data-selected="selected || undefined"
        @pointerenter="split = true"
        @focusin="split = true"
    >
        <div class="card-thumb">
            <img
                v-if="video.thumbnail_url"
                :src="video.thumbnail_url"
                alt=""
                :loading="eager ? 'eager' : 'lazy'"
            />
            <template v-if="split && video.thumbnail_url">
                <span class="card-split card-split-red" aria-hidden="true">
                    <img :src="video.thumbnail_url" alt="" />
                </span>
                <span class="card-split card-split-blue" aria-hidden="true">
                    <img :src="video.thumbnail_url" alt="" />
                </span>
            </template>
            <span v-if="watched" class="card-progress" aria-hidden="true" />
            <span v-if="selected" class="card-check" aria-hidden="true">
                <CheckIcon class="size-4" />
            </span>
        </div>

        <div class="min-w-0">
            <h3 class="card-title">
                <a
                    :href="selectable ? undefined : videoUrl"
                    :target="selectable ? undefined : '_blank'"
                    :rel="selectable ? undefined : 'noopener'"
                    :role="selectable ? 'button' : undefined"
                    :tabindex="selectable ? 0 : undefined"
                    :aria-pressed="selectable ? selected : undefined"
                    class="card-link"
                    @click="onClick"
                    @keydown.enter="onKey"
                    @keydown.space="onKey"
                    >{{ video.title }}</a
                >
            </h3>
            <p class="card-channel">
                <span class="truncate">{{ video.channel.name }}</span>
                <StarIconSolid
                    v-if="starred"
                    class="card-star"
                    aria-label="Starred channel"
                />
            </p>
            <div class="card-foot">
                <time
                    :datetime="video.published_at"
                    :title="new Date(video.published_at).toLocaleString()"
                    >{{ age }}</time
                >
                <div
                    v-if="!selectable"
                    class="card-actions"
                    role="group"
                    :aria-label="`Actions for ${video.title}`"
                >
                    <button
                        type="button"
                        class="card-action"
                        data-action="watched"
                        :aria-pressed="watched"
                        aria-label="Watched"
                        :title="
                            watched ? 'Mark as unwatched' : 'Mark as watched'
                        "
                        @click="emit('toggle-watched')"
                    >
                        <component
                            :is="watched ? CheckCircleIconSolid : EyeIcon"
                            class="size-5"
                            aria-hidden="true"
                        />
                    </button>
                    <button
                        type="button"
                        class="card-action"
                        data-action="star"
                        :aria-pressed="starred"
                        :aria-label="`Star ${video.channel.name}`"
                        :title="starred ? 'Unstar channel' : 'Star channel'"
                        @click="emit('toggle-star')"
                    >
                        <component
                            :is="starred ? StarIconSolid : StarIcon"
                            class="size-5"
                            aria-hidden="true"
                        />
                    </button>
                    <button
                        type="button"
                        class="card-action"
                        aria-label="Hide video"
                        title="Hide video"
                        @click="emit('hide')"
                    >
                        <NoSymbolIcon class="size-5" aria-hidden="true" />
                    </button>
                </div>
            </div>
        </div>
    </article>
</template>

<style scoped>
.card {
    position: relative;
    isolation: isolate;
    display: flex;
    min-width: 0;
    flex-direction: column;
    gap: 0.75rem;
}

/* Hover plate, drawn behind the card so the image stays put. */
.card::before {
    position: absolute;
    inset: -0.3125rem;
    z-index: -1;
    border-radius: calc(var(--radius-card) + 0.25rem);
    background: var(--card);
    opacity: 0;
    content: '';
    transition: opacity var(--duration-short) var(--ease-enter);
}

.card:hover::before,
.card:focus-within::before {
    opacity: 1;
}

.card-thumb {
    position: relative;
    isolation: isolate;
    overflow: hidden;
    aspect-ratio: 16 / 9;
    border-radius: var(--radius-thumb);
    background: var(--muted);
}

.card-thumb img {
    width: 100%;
    height: 100%;
    object-fit: cover;
}

/* Watched steps back: a dimmer image, a quieter title and the resume bar. */
.card[data-watched] .card-thumb > img {
    opacity: 0.7;
}

.card[data-watched] .card-title {
    color: var(--muted-foreground);
}

.card[data-starred] .card-thumb {
    box-shadow: 0 0 0 2px var(--star);
}

.card[data-selected] .card-thumb {
    box-shadow:
        0 0 0 2px var(--background),
        0 0 0 4px var(--cherry);
}

/* Soft chroma split: the image again in a red and a blue channel, a hair
   apart. */
.card-split {
    position: absolute;
    inset: 0;
    z-index: 1;
    opacity: 0;
    mix-blend-mode: screen;
    pointer-events: none;
    transition:
        opacity var(--duration-short) var(--ease-enter),
        transform var(--duration-short) var(--ease-enter);
}

.card-split img {
    mix-blend-mode: multiply;
}

.card-split-red {
    background: var(--split-red);
}

.card-split-blue {
    background: var(--split-blue);
}

.card:is(:hover, :focus-within) .card-split {
    opacity: 0.4;
}

.card:is(:hover, :focus-within) .card-split-red {
    transform: translateX(-2px);
}

.card:is(:hover, :focus-within) .card-split-blue {
    transform: translateX(2px);
}

/* The layers mount under the pointer, so the first hover needs a start. */
@starting-style {
    .card:is(:hover, :focus-within) .card-split {
        opacity: 0;
        transform: none;
    }
}

.card-progress {
    position: absolute;
    right: 0;
    bottom: 0;
    left: 0;
    z-index: 2;
    height: 4px;
    background: var(--cherry);
    transform-origin: left;
    animation: card-fill var(--duration-long) var(--ease-enter);
}

@keyframes card-fill {
    from {
        transform: scaleX(0);
    }
}

.card-check {
    position: absolute;
    top: 0.5rem;
    left: 0.5rem;
    z-index: 2;
    display: flex;
    padding: 0.25rem;
    border-radius: 999px;
    background: var(--cherry-solid);
    color: var(--cherry-foreground);
}

.card-title {
    display: -webkit-box;
    min-width: 0;
    margin-bottom: 0.25rem;
    overflow: hidden;
    font-size: 0.9375rem;
    font-weight: 600;
    line-height: 1.375;
    letter-spacing: -0.01em;
    overflow-wrap: break-word;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
}

/* Stretched link: the whole card is the target. The actions sit above it. */
.card-link::after {
    position: absolute;
    inset: 0;
    z-index: 1;
    border-radius: var(--radius-card);
    content: '';
}

.card-link:focus-visible {
    outline: none;
}

.card-link:focus-visible::after {
    outline: 2px solid var(--ring);
    outline-offset: 0.25rem;
}

.card-channel {
    display: flex;
    align-items: center;
    gap: 0.25rem;
    color: var(--muted-foreground);
    font-size: 0.8125rem;
    line-height: 1.4;
}

.card-star {
    width: 0.875rem;
    height: 0.875rem;
    flex: none;
    color: var(--star);
}

.card-foot {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem;
    color: var(--subtle-foreground);
    font-size: 0.8125rem;
}

.card-actions {
    position: relative;
    z-index: 2;
    display: flex;
    /* Full hit areas without pushing the age line down. */
    margin: -0.5rem -0.375rem -0.5rem 0;
}

.card-action {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 2.25rem;
    height: 2.25rem;
    border-radius: 999px;
    color: var(--subtle-foreground);
    transition:
        background-color var(--duration-micro) var(--ease-enter),
        color var(--duration-micro) var(--ease-enter);
}

@media (pointer: coarse) {
    .card-action {
        width: 2.75rem;
        height: 2.75rem;
    }
}

.card-action:hover {
    background: var(--muted);
    color: var(--foreground);
}

.card-action:active {
    background: var(--border-strong);
}

.card-action:focus-visible {
    outline: 2px solid var(--ring);
    outline-offset: -2px;
}

.card-action[data-action='watched'][aria-pressed='true'] {
    color: var(--cherry);
}

.card-action[data-action='star'][aria-pressed='true'] {
    color: var(--star);
}

@media (prefers-reduced-motion: reduce) {
    .card::before,
    .card-split {
        transition: none;
    }

    .card-progress {
        animation: none;
    }

    .card:is(:hover, :focus-within) .card-split {
        transform: none;
    }
}
</style>

<script setup lang="ts">
import { CheckIcon, StarIcon } from '@heroicons/vue/24/solid';
import { computed } from 'vue';
import MockThumb from '../MockThumb.vue';
import { hiResThumb, videoUrl } from '../useMockupFeed';
import type { MockFeed, MockVideo } from '../useMockupFeed';

const props = defineProps<{
    video: MockVideo;
    feed: MockFeed;
    /** The day's opening title: full row, image beside its caption. */
    featured?: boolean;
}>();

const watched = computed(() => props.video.user_state === 'watched');
const fav = computed(() => props.feed.isFavourite(props.video));
const selected = computed(() =>
    props.feed.unsubSelected.has(props.video.channel.id),
);
const time = computed(() =>
    new Date(props.video.published_at).toLocaleTimeString(undefined, {
        hour: '2-digit',
        minute: '2-digit',
    }),
);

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
        class="c-card mk-card"
        :data-featured="featured || undefined"
        :data-watched="watched || undefined"
        :data-selected="selected || undefined"
    >
        <MockThumb
            :key="featured ? 'feature' : 'frame'"
            :src="featured ? hiResThumb(video) : video.thumbnail_url"
            :fallback="video.thumbnail_url"
            alt=""
            class="c-thumb"
        >
            <span v-if="selected" class="c-sel" aria-hidden="true">
                <CheckIcon class="size-4" />
            </span>
        </MockThumb>
        <h3 class="c-title">
            <a
                :href="feed.unsubActive.value ? undefined : videoUrl(video)"
                target="_blank"
                rel="noopener"
                class="c-link"
                :role="feed.unsubActive.value ? 'button' : undefined"
                :tabindex="feed.unsubActive.value ? 0 : undefined"
                :aria-pressed="feed.unsubActive.value ? selected : undefined"
                @click="onOpen"
                >{{ video.title }}</a
            >
        </h3>
        <p class="c-meta">
            <span class="c-channel">
                <StarIcon
                    v-if="fav"
                    class="c-star"
                    aria-label="Starred channel"
                />
                {{ video.channel.name }}
            </span>
            <time :datetime="video.published_at">{{ time }}</time>
            <span v-if="watched" class="c-seen">Seen</span>
        </p>
        <div v-if="!feed.unsubActive.value" class="c-acts">
            <button type="button" @click="feed.toggleWatched(video)">
                {{ watched ? 'Mark unseen' : 'Mark seen' }}
            </button>
            <button type="button" @click="feed.toggleFavourite(video)">
                {{ fav ? 'Unstar channel' : 'Star channel' }}
            </button>
            <button type="button" @click="feed.hide(video)">Hide</button>
        </div>
    </article>
</template>

<style scoped>
/* Featured: the day's first title takes the row, caption beside it. */
@media (min-width: 64rem) {
    .c-card[data-featured] {
        grid-column: 1 / -1;
        display: grid;
        grid-template-columns: minmax(0, 3fr) minmax(0, 2fr);
        grid-template-rows: auto auto 1fr;
        column-gap: 2.5rem;
        row-gap: 0.75rem;
        align-items: start;
    }

    .c-card[data-featured] .c-thumb {
        grid-row: 1 / span 3;
    }

    .c-card[data-featured] .c-title {
        padding-top: 0.25rem;
        font-size: clamp(1.75rem, 2.6vw, 2.5rem);
        line-height: 1.08;
        letter-spacing: -0.025em;
    }
}

.c-card {
    position: relative;
    display: flex;
    flex-direction: column;
    gap: 0.625rem;
}

.c-thumb {
    aspect-ratio: 16 / 9;
}

.c-thumb :deep(img) {
    transition:
        opacity var(--mk-dur-long) var(--mk-ease-out),
        filter var(--mk-dur-long) var(--mk-ease-out);
}

.c-card[data-watched] .c-thumb :deep(img) {
    opacity: 0.45;
    filter: grayscale(1);
}

.c-card[data-selected] .c-thumb {
    box-shadow:
        0 0 0 2px var(--mk-bg),
        0 0 0 4px var(--mk-signal);
}

.c-sel {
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

.c-title {
    font-family: var(--mk-font-display);
    font-size: 1.3125rem;
    font-weight: 500;
    line-height: 1.2;
    letter-spacing: -0.01em;
    overflow-wrap: break-word;
    min-width: 0;
    text-wrap: pretty;
}

/* Hover: a cherry underline draws in under the title. */
.c-link {
    background-image: linear-gradient(var(--mk-signal), var(--mk-signal));
    background-position: 0 100%;
    background-repeat: no-repeat;
    background-size: 0% 1px;
    transition: background-size var(--mk-dur-long) var(--mk-ease-out);
}

.c-card:hover .c-link,
.c-link:focus-visible {
    background-size: 100% 1px;
}

.c-link::after {
    content: '';
    position: absolute;
    inset: 0;
    z-index: 1;
}

.c-link:focus-visible {
    outline: none;
}

.c-link:focus-visible::after {
    outline: 2px solid var(--mk-focus);
    outline-offset: 0.375rem;
}

.c-card[data-watched] .c-title {
    color: var(--mk-ink-3);
}

.c-meta {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 0.25rem 0.875rem;
    color: var(--mk-ink-2);
    font-size: 0.875rem;
}

.c-channel {
    display: flex;
    align-items: center;
    gap: 0.25rem;
    color: var(--mk-ink);
    font-weight: 500;
}

.c-star {
    width: 0.875rem;
    height: 0.875rem;
    color: var(--mk-fav);
}

.c-meta time {
    font-variant-numeric: tabular-nums;
}

.c-seen {
    color: var(--mk-signal);
}

.c-acts {
    position: relative;
    z-index: 2;
    display: flex;
    flex-wrap: wrap;
    gap: 0 1rem;
    opacity: 0;
    transition: opacity var(--mk-dur-short) var(--mk-ease-out);
}

.c-card:hover .c-acts,
.c-card:focus-within .c-acts {
    opacity: 1;
}

@media (pointer: coarse) {
    .c-acts {
        opacity: 1;
    }
}

.c-acts button {
    min-height: 2rem;
    color: var(--mk-ink-3);
    font-size: 0.8125rem;
    transition: color var(--mk-dur-micro) var(--mk-ease-out);
}

.c-acts button:hover {
    color: var(--mk-ink);
}

@media (pointer: coarse) {
    .c-acts button {
        min-height: 2.75rem;
    }
}
</style>

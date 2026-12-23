<script setup lang="ts">
import { ref } from 'vue';

/**
 * Thumbnail with the tweak treatments (scanline, chroma split). `src` may be
 * a high-res URL; `fallback` loads if it 404s (YouTube has no maxres frame
 * for some videos).
 */
const props = defineProps<{
    src: string | null;
    fallback?: string | null;
    alt: string;
    eager?: boolean;
}>();

const current = ref(props.src);

const onError = () => {
    if (props.fallback && current.value !== props.fallback) {
        current.value = props.fallback;
    }
};
</script>

<template>
    <div class="mk-thumb">
        <img
            v-if="current"
            :src="current"
            :alt="alt"
            :loading="eager ? 'eager' : 'lazy'"
            :fetchpriority="eager ? 'high' : undefined"
            @error="onError"
        />
        <span v-if="current" class="mk-split mk-split-r" aria-hidden="true">
            <img :src="current" alt="" loading="lazy" />
        </span>
        <span v-if="current" class="mk-split mk-split-b" aria-hidden="true">
            <img :src="current" alt="" loading="lazy" />
        </span>
        <slot />
    </div>
</template>

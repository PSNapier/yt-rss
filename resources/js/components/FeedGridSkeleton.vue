<script setup lang="ts">
withDefaults(defineProps<{ count?: number; shorts?: boolean }>(), {
    count: 10,
});
</script>

<template>
    <div
        class="feed-grid"
        :class="{ 'feed-grid-shorts': shorts }"
        role="status"
    >
        <span class="sr-only">Loading videos</span>
        <div
            v-for="n in count"
            :key="n"
            class="flex flex-col gap-3"
            aria-hidden="true"
        >
            <div
                class="feed-skeleton rounded-(--radius-thumb)"
                :class="shorts ? 'aspect-9/16' : 'aspect-video'"
            />
            <div class="flex flex-col gap-2">
                <div class="feed-skeleton h-3.5 rounded-sm" />
                <div class="feed-skeleton h-3.5 w-3/5 rounded-sm" />
            </div>
        </div>
    </div>
</template>

import { router } from '@inertiajs/vue3';
import { onMounted, onUnmounted, reactive, watch } from 'vue';

/**
 * Tweaks panel state, mirrored to the URL query so any combination is a
 * shareable link. Every axis ends up as a data attribute on the mockup
 * wrapper, and CSS in the "Mockup tokens" block swaps tokens from those.
 */

export const axes = {
    v: ['original', 'a', 'b', 'c', 'd'],
    theme: ['dark', 'light'],
    color: ['cherry', 'cyan', 'anaglyph', 'gold'],
    type: ['geist', 'plex', 'news', 'archivo'],
    motion: ['off', 'subtle', 'lively'],
    density: ['compact', 'default', 'roomy'],
    shape: ['sharp', 'soft', 'pill'],
    thumb: ['plain', 'grain', 'split', 'soft-split'],
    stats: ['board', 'strip'],
    guide: ['morph', 'drag'],
} as const;

export type Axis = keyof typeof axes;
export type Tweaks = { [K in Axis]: (typeof axes)[K][number] };
export type Version = Tweaks['v'];

export const axisLabels: Record<Axis, string> = {
    v: 'Version',
    theme: 'Theme',
    color: 'Colour',
    type: 'Type',
    motion: 'Motion',
    density: 'Density',
    shape: 'Card shape',
    thumb: 'Thumbnail',
    stats: 'Watch stats (A)',
    guide: 'Guide toggle (A)',
};

export const optionLabels: Record<string, string> = {
    original: 'Original',
    a: 'A',
    b: 'B',
    c: 'C',
    d: 'D',
    dark: 'Dark',
    light: 'Light',
    cherry: 'Cherry',
    cyan: 'Cherry + cyan',
    anaglyph: 'Anaglyph',
    gold: 'Cherry + gold',
    geist: 'Geist',
    plex: 'Plex',
    news: 'Newsreader',
    archivo: 'Archivo',
    off: 'Off',
    subtle: 'Subtle',
    lively: 'Lively',
    compact: 'Compact',
    default: 'Default',
    roomy: 'Roomy',
    sharp: 'Sharp',
    soft: 'Soft',
    pill: 'Pill',
    plain: 'Plain',
    grain: 'Scanline',
    split: 'Chroma split',
    'soft-split': 'Soft split',
    board: 'Board',
    strip: 'Strip',
    morph: 'Morph chevron',
    drag: 'Drag to resize',
};

type DirectionDefaults = Omit<Tweaks, 'v' | 'theme'>;

/** Each direction's own best setting, used when the URL leaves an axis out. */
export const directionDefaults: Record<Version, DirectionDefaults> = {
    original: {
        color: 'cherry',
        type: 'geist',
        motion: 'subtle',
        density: 'default',
        shape: 'soft',
        thumb: 'plain',
        stats: 'board',
        guide: 'morph',
    },
    a: {
        color: 'cherry',
        type: 'plex',
        motion: 'lively',
        density: 'compact',
        shape: 'soft',
        thumb: 'soft-split',
        stats: 'board',
        guide: 'morph',
    },
    b: {
        color: 'cyan',
        type: 'plex',
        motion: 'subtle',
        density: 'compact',
        shape: 'sharp',
        thumb: 'grain',
        stats: 'board',
        guide: 'morph',
    },
    c: {
        color: 'cherry',
        type: 'news',
        motion: 'subtle',
        density: 'roomy',
        shape: 'sharp',
        thumb: 'plain',
        stats: 'board',
        guide: 'morph',
    },
    d: {
        color: 'gold',
        type: 'archivo',
        motion: 'lively',
        density: 'default',
        shape: 'sharp',
        thumb: 'plain',
        stats: 'board',
        guide: 'morph',
    },
};

function pick<K extends Axis>(
    query: URLSearchParams,
    key: K,
    fallback: Tweaks[K],
): Tweaks[K] {
    const raw = query.get(key);

    return (axes[key] as readonly string[]).includes(raw ?? '')
        ? (raw as Tweaks[K])
        : fallback;
}

export function readTweaks(search: string): Tweaks {
    const query = new URLSearchParams(search);
    const v = pick(query, 'v', 'a');
    const d = directionDefaults[v];

    return {
        v,
        theme: pick(query, 'theme', 'dark'),
        color: pick(query, 'color', d.color),
        type: pick(query, 'type', d.type),
        motion: pick(query, 'motion', d.motion),
        density: pick(query, 'density', d.density),
        shape: pick(query, 'shape', d.shape),
        thumb: pick(query, 'thumb', d.thumb),
        stats: pick(query, 'stats', d.stats),
        guide: pick(query, 'guide', d.guide),
    };
}

export function useTweaks(initialSearch: string) {
    const state = reactive<Tweaks>(readTweaks(initialSearch));

    const set = <K extends Axis>(key: K, value: Tweaks[K]) => {
        if (key === 'v') {
            // A new version starts from its own defaults. Theme carries over.
            Object.assign(state, directionDefaults[value as Version]);
        }

        state[key] = value;
    };

    const toQuery = (): string => {
        const query = new URLSearchParams(window.location.search);
        query.delete('cursor');

        for (const key of Object.keys(axes) as Axis[]) {
            query.set(key, state[key]);
        }

        return query.toString();
    };

    const sync = () => {
        {
            if (typeof window === 'undefined') {
                return;
            }

            const url = `${window.location.pathname}?${toQuery()}`;
            // Keep Inertia's history entry intact: only the URL changes.
            window.history.replaceState(window.history.state, '', url);
            document.documentElement.classList.toggle(
                'dark',
                state.theme === 'dark',
            );
        }
    };

    watch(state, sync, { deep: true, immediate: true });
    // Inertia writes its own URL on boot and after each visit, so write ours
    // again whenever it settles.
    let stop: (() => void) | null = null;
    onMounted(() => {
        window.setTimeout(sync, 0);
        stop = router.on('navigate', () => window.setTimeout(sync, 0));
    });
    onUnmounted(() => stop?.());

    return { state, set };
}

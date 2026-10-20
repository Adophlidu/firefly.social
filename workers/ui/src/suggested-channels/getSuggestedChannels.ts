import { mergeLists } from '@dimensiondev/utils/mergeLists';

import { CURATED_SOURCES, type CuratedSource } from '#/suggested-channels/channels.js';
import type { SuggestedChannel } from '#/suggested-channels/types.js';

// FNV-1a: turns the seed string into a 32-bit integer.
function hashSeed(seed: string) {
    let hash = 0x811c9dc5;
    for (let i = 0; i < seed.length; i += 1) {
        hash ^= seed.charCodeAt(i);
        hash = Math.imul(hash, 0x01000193);
    }
    return hash >>> 0;
}

// mulberry32: a small deterministic PRNG, so the same seed always yields the same picks.
function createRandom(seed: number) {
    let state = seed;
    return () => {
        state = (state + 0x6d2b79f5) | 0;
        let t = Math.imul(state ^ (state >>> 15), 1 | state);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

function shuffle<T>(list: T[], random: () => number) {
    const result = [...list];
    for (let i = result.length - 1; i > 0; i -= 1) {
        const j = Math.floor(random() * (i + 1));
        [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
}

function pickChannels({ source, pinned, pool }: CuratedSource, count: number, random: () => number) {
    return [...pinned, ...shuffle(pool, random)].slice(0, count).map((channel) => ({ ...channel, source }));
}

/**
 * Picks `count` channels per network from the curated lists. The same seed always gives the same
 * result, so callers vary it per viewer and per hour.
 */
export function getTrendingChannels(seed: string, count: number): SuggestedChannel[] {
    const random = createRandom(hashSeed(seed));
    return mergeLists(...CURATED_SOURCES.map((curated) => pickChannels(curated, count, random)));
}

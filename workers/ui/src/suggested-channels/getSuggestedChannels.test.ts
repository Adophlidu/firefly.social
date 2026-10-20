import { Source } from '@dimensiondev/enums';
import { describe, expect, it } from 'vitest';

import { CURATED_SOURCES } from '#/suggested-channels/channels.js';
import { getTrendingChannels } from '#/suggested-channels/getSuggestedChannels.js';

const ids = (seed: string) => getTrendingChannels(seed, 3).map((channel) => `${channel.source}:${channel.id}`);

describe('getTrendingChannels', () => {
    it('returns the same picks for the same seed', () => {
        expect(ids('viewer-a:493000')).toEqual(ids('viewer-a:493000'));
    });

    it('varies the picks across seeds', () => {
        const results = new Set(Array.from({ length: 20 }, (_, i) => ids(`viewer-${i}:493000`).join(',')));
        expect(results.size).toBeGreaterThan(1);
    });

    it('picks three channels per source, interleaved and without duplicates', () => {
        const channels = getTrendingChannels('seed', 3);
        expect(channels).toHaveLength(9);
        expect(channels.slice(0, 3).map((channel) => channel.source)).toEqual([
            Source.Farcaster,
            Source.Lens,
            Source.Bsky,
        ]);
        expect(new Set(ids('seed')).size).toBe(9);
    });

    it('always leads each source with its pinned channels', () => {
        for (let i = 0; i < 20; i += 1) {
            const channels = getTrendingChannels(`seed-${i}`, 3);
            for (const { source, pinned } of CURATED_SOURCES) {
                const picked = channels.filter((channel) => channel.source === source);
                expect(picked.slice(0, pinned.length).map((channel) => channel.id)).toEqual(
                    pinned.map((channel) => channel.id),
                );
            }
        }
    });

    it('keeps the curated lists free of duplicate ids', () => {
        for (const { pinned, pool } of CURATED_SOURCES) {
            const all = [...pinned, ...pool].map((channel) => channel.id);
            expect(new Set(all).size).toBe(all.length);
        }
    });
});

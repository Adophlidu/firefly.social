import { Source } from '@dimensiondev/enums';
import { describe, expect, it } from 'vitest';

import { resolveChannelName } from '#/helpers/resolveChannelName.js';
import type { Channel } from '#/providers/types/SocialMedia.js';

function makeChannel(source: Source, name: string): Channel {
    return { source, id: name, name } as unknown as Channel;
}

describe('resolveChannelName', () => {
    it('adds the source prefix', () => {
        expect(resolveChannelName(makeChannel(Source.Farcaster, 'replyguys'))).toBe('/replyguys');
        expect(resolveChannelName(makeChannel(Source.Lens, 'club'))).toBe('#club');
        expect(resolveChannelName(makeChannel(Source.Bsky, 'feed'))).toBe('#feed');
    });

    it('does not duplicate a prefix already in the name', () => {
        expect(resolveChannelName(makeChannel(Source.Farcaster, '/replyguys'))).toBe('/replyguys');
        expect(resolveChannelName(makeChannel(Source.Lens, '#club'))).toBe('#club');
    });

    it('skips the prefix when disabled or the name is empty', () => {
        expect(resolveChannelName(makeChannel(Source.Farcaster, 'replyguys'), false)).toBe('replyguys');
        expect(resolveChannelName(makeChannel(Source.Farcaster, ''))).toBe('');
    });
});

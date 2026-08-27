import { describe, expect, test, vi } from 'vitest';

const { assertSession, getTimeline } = vi.hoisted(() => ({
    assertSession: vi.fn(() => {
        throw new Error('No session found.');
    }),
    getTimeline: vi.fn(),
}));

vi.mock('#/providers/bsky/SessionHolder.js', () => ({
    bskySessionHolder: { agent: { getTimeline }, assertSession },
}));

import { discoverBskyPostsById } from '#/providers/bsky/discoverBskyPostsById.js';

describe('discoverBskyPostsById', () => {
    test('fails closed before using the public agent when no private session exists', async () => {
        await expect(discoverBskyPostsById('did:plc:private')).rejects.toThrow('No session found.');

        expect(assertSession).toHaveBeenCalledOnce();
        expect(getTimeline).not.toHaveBeenCalled();
    });
});

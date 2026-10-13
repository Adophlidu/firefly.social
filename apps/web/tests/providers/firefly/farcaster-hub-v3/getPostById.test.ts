import { beforeEach, describe, expect, it, vi } from 'vitest';

import { getPostById } from '#/providers/firefly/farcaster-hub-v3/getPostById.js';
import { fireflySessionHolder } from '#/providers/firefly/SessionHolder.js';

vi.mock('#/providers/farcaster/SessionHolder.js', () => ({
    farcasterSessionHolder: {
        withSession: (callback: (session: null) => unknown) => callback(null),
    },
}));

vi.mock('#/providers/firefly/SessionHolder.js', () => ({
    fireflySessionHolder: {
        fetch: vi.fn(),
    },
}));

const REPLY_HASH = '0x535dfc55ee2c7d1ff6e4b497bfd1727e27b6aa0e';
const PARENT_HASH = '0x1b6bde8796fef47f2082b035edec4f01de47f156';

const mockedFetch = vi.mocked(fireflySessionHolder.fetch);

function createCast(overrides: Record<string, unknown> = {}) {
    return {
        fid: 1,
        hash: REPLY_HASH,
        text: 'hello',
        timestamp: '2026-10-12T02:45:00.000Z',
        parent_hash: null,
        parentCast: null,
        rootParentCast: null,
        mentions_user: [],
        ...overrides,
    };
}

describe('getPostById (farcaster-hub-v3)', () => {
    beforeEach(() => {
        mockedFetch.mockReset();
    });

    it('flags a reply whose parent cast is gone', async () => {
        mockedFetch.mockResolvedValue({ data: createCast({ parent_hash: PARENT_HASH }) });

        const post = await getPostById(REPLY_HASH);

        expect(post.parentPostId).toBe(PARENT_HASH);
        expect(post.commentOn).toBeUndefined();
        expect(post.isParentDeleted).toBe(true);
    });

    it('does not flag a reply whose parent cast is returned', async () => {
        mockedFetch.mockResolvedValue({
            data: createCast({ parent_hash: PARENT_HASH, parentCast: createCast({ hash: PARENT_HASH }) }),
        });

        const post = await getPostById(REPLY_HASH);

        expect(post.commentOn?.postId).toBe(PARENT_HASH);
        expect(post.isParentDeleted).toBeUndefined();
    });

    it('does not flag a top-level cast', async () => {
        mockedFetch.mockResolvedValue({ data: createCast() });

        const post = await getPostById(REPLY_HASH);

        expect(post.isParentDeleted).toBeUndefined();
    });
});

import { PostType, Source } from '@dimensiondev/enums';
import { createPageable } from '@dimensiondev/utils/pageable';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
    getCommentsByPostId: vi.fn(),
    getLensPostById: vi.fn(),
    resolveSocialMediaProvider: vi.fn(),
}));

vi.mock('#/helpers/memoizeWithRedis.js', () => ({
    memoizeWithRedis: <T extends (...args: never[]) => unknown>(fn: T) => fn,
}));

vi.mock('#/providers/lens/getCommentsByPostId.js', () => ({
    getCommentsByPostId: mocks.getCommentsByPostId,
}));

vi.mock('#/providers/lens/getLensPostById.js', () => ({
    getLensPostById: mocks.getLensPostById,
}));

vi.mock('#/helpers/resolveSocialMediaProvider.js', () => ({
    resolveSocialMediaProvider: mocks.resolveSocialMediaProvider,
}));

import { getLensThreadByPostId } from '#/providers/lens/getLensThreadByPostId.js';
import { type Post, type Profile, ProfileStatus } from '#/providers/types/SocialMedia.js';
import { getThreads } from '#/services/getThreads.js';

const ALICE_ADDRESS = '0x1111111111111111111111111111111111111111';
const BOB_ADDRESS = '0x2222222222222222222222222222222222222222';

function createAuthor(address: string, handle: string): Profile {
    return {
        profileId: address,
        profileSource: Source.Lens,
        source: Source.Lens,
        displayName: handle,
        handle,
        fullHandle: handle,
        pfp: '',
        followerCount: 0,
        followingCount: 0,
        status: ProfileStatus.Active,
        verified: false,
        isProUser: false,
    };
}

function createPost(postId: string, overrides: Partial<Post> = {}): Post {
    return {
        publicationId: postId,
        postId,
        source: Source.Lens,
        type: PostType.Post,
        timestamp: 1000,
        author: createAuthor(ALICE_ADDRESS, 'alice'),
        metadata: { locale: 'en', content: { content: postId } },
        stats: { comments: 0, mirrors: 0, reactions: 0 },
        ...overrides,
    };
}

beforeEach(() => {
    vi.clearAllMocks();
});

describe('getLensThreadByPostId', () => {
    it('walks upward through a deleted middle post and downward to later replies', async () => {
        const p1 = createPost('p1', { timestamp: 1000 });
        const p2Ref = createPost('p2', { type: PostType.Comment, timestamp: 2000, isHidden: true });
        const p2Full = createPost('p2', { type: PostType.Comment, timestamp: 2000, isHidden: true, commentOn: p1 });
        const p3 = createPost('p3', { type: PostType.Comment, timestamp: 3000, root: p1, commentOn: p2Ref });
        const p4 = createPost('p4', { type: PostType.Comment, timestamp: 4000, root: p1, commentOn: p3 });

        mocks.getLensPostById.mockResolvedValueOnce(p2Full);
        mocks.getCommentsByPostId
            .mockResolvedValueOnce(createPageable([p4], undefined))
            .mockResolvedValueOnce(createPageable([], undefined));

        const thread = await getLensThreadByPostId('p3', p3);

        expect(thread.map((p) => [p.postId, Boolean(p.isHidden)])).toEqual([
            ['p1', false],
            ['p2', true],
            ['p3', false],
            ['p4', false],
        ]);
        expect(mocks.getLensPostById).toHaveBeenCalledWith('p2');
        expect(mocks.getCommentsByPostId).toHaveBeenCalledWith('p3', undefined, false, [ALICE_ADDRESS]);
    });

    it('reconstructs the full thread when viewing the deleted middle post directly', async () => {
        const p1 = createPost('p1', { timestamp: 1000 });
        const p2Deleted = createPost('p2', { type: PostType.Comment, timestamp: 2000, isHidden: true, commentOn: p1 });
        const p3 = createPost('p3', { type: PostType.Comment, timestamp: 3000, root: p1, commentOn: p2Deleted });

        mocks.getCommentsByPostId
            .mockResolvedValueOnce(createPageable([p3], undefined))
            .mockResolvedValueOnce(createPageable([], undefined));

        const thread = await getLensThreadByPostId('p2', p2Deleted);

        expect(thread.map((p) => [p.postId, Boolean(p.isHidden)])).toEqual([
            ['p1', false],
            ['p2', true],
            ['p3', false],
        ]);
        expect(mocks.getLensPostById).not.toHaveBeenCalled();
    });

    it('picks the earliest same-author reply when postReferences returns comments newest-first', async () => {
        const p1 = createPost('p1', { timestamp: 1000 });
        const p2Earlier = createPost('p2-thread', { type: PostType.Comment, timestamp: 2000, commentOn: p1 });
        const p2Later = createPost('p2-later', { type: PostType.Comment, timestamp: 5000, commentOn: p1 });
        const p3 = createPost('p3', { type: PostType.Comment, timestamp: 3000, root: p1, commentOn: p2Earlier });

        mocks.getCommentsByPostId
            .mockResolvedValueOnce(createPageable([p2Later, p2Earlier], undefined))
            .mockResolvedValueOnce(createPageable([p3], undefined))
            .mockResolvedValueOnce(createPageable([], undefined));

        const thread = await getLensThreadByPostId('p1', p1);

        expect(thread.map((p) => p.postId)).toEqual(['p1', 'p2-thread', 'p3']);
    });

    it('stops walking upward when parent belongs to a different author', async () => {
        const bobPost = createPost('bob-root', { author: createAuthor(BOB_ADDRESS, 'bob'), timestamp: 1000 });
        const aliceReply = createPost('alice-reply', {
            type: PostType.Comment,
            timestamp: 2000,
            commentOn: bobPost,
        });

        mocks.getCommentsByPostId.mockResolvedValueOnce(createPageable([], undefined));

        const thread = await getLensThreadByPostId('alice-reply', aliceReply);

        expect(thread.map((p) => p.postId)).toEqual(['alice-reply']);
        expect(mocks.getLensPostById).not.toHaveBeenCalled();
    });
});

describe('getThreads — Lens', () => {
    it('still resolves a reply thread when root.stats.comments dropped to 0 after middle-post deletion', async () => {
        const p1 = createPost('p1', { timestamp: 1000, stats: { comments: 0, mirrors: 0, reactions: 0 } });
        const p2Deleted = createPost('p2', { type: PostType.Comment, timestamp: 2000, isHidden: true, commentOn: p1 });
        const p3 = createPost('p3', { type: PostType.Comment, timestamp: 3000, root: p1, commentOn: p2Deleted });

        const getThreadByPostId = vi.fn().mockResolvedValue([p1, p2Deleted, p3]);
        mocks.resolveSocialMediaProvider.mockReturnValue({ getThreadByPostId });

        const result = await getThreads(p3, Source.Lens);

        expect(getThreadByPostId).toHaveBeenCalledWith('p3', p3);
        expect(result.data.map((p) => p.postId)).toEqual(['p1', 'p2', 'p3']);
    });

    it('short-circuits a standalone root post with zero comments', async () => {
        const p1 = createPost('p1', { timestamp: 1000, stats: { comments: 0, mirrors: 0, reactions: 0 } });
        const getThreadByPostId = vi.fn();
        mocks.resolveSocialMediaProvider.mockReturnValue({ getThreadByPostId });

        const result = await getThreads(p1, Source.Lens);

        expect(result.data).toEqual([]);
        expect(getThreadByPostId).not.toHaveBeenCalled();
    });
});

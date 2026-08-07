import type { SocialSource } from '@dimensiondev/enums';
import { PostType, Source } from '@dimensiondev/enums';
import { describe, expect, test } from 'vitest';

import { mergeThreadPosts } from '#/helpers/mergeThreadPosts.js';
import { ProfileStatus, type Post, type Profile } from '#/providers/types/SocialMedia.js';

function author(id: string, source: SocialSource): Profile {
    return {
        profileId: id,
        profileSource: source,
        source,
        displayName: id,
        handle: id,
        fullHandle: id,
        pfp: '',
        followerCount: 0,
        followingCount: 0,
        status: ProfileStatus.Active,
        verified: false,
        isProUser: false,
    };
}

function post(source: SocialSource, postId: string, overrides: Partial<Post> = {}): Post {
    return {
        publicationId: postId,
        postId,
        source,
        type: PostType.Post,
        author: author('alice', source),
        metadata: { locale: 'en', content: { content: postId } },
        ...overrides,
    } as Post;
}

describe('mergeThreadPosts — Farcaster', () => {
    test('flattens a root post carrying an inline 2-post thread into its last reply', () => {
        const alice = author('alice', Source.Farcaster);
        const reply1 = post(Source.Farcaster, 'reply1', { author: alice });
        const reply2 = post(Source.Farcaster, 'reply2', { author: alice });
        const root = post(Source.Farcaster, 'root', { author: alice, threads: [reply1, reply2] });

        const result = mergeThreadPosts(Source.Farcaster, [root]);

        expect(result).toHaveLength(1);
        expect(result[0].postId).toBe('reply2');
        expect(result[0].isThread).toBe(true);
        expect(result[0].commentOn?.postId).toBe('reply1');
        expect(result[0].root?.postId).toBe('root');
    });
});

describe('mergeThreadPosts — Lens', () => {
    test('marks a self-reply comment as a thread when author/root/commentOn all match', () => {
        const alice = author('alice', Source.Lens);
        const rootPost = post(Source.Lens, 'root-pub', { author: alice });
        const comment = post(Source.Lens, 'comment-pub', {
            author: alice,
            type: PostType.Comment,
            commentOn: rootPost,
            root: rootPost,
        });
        comment.firstComment = comment;

        const result = mergeThreadPosts(Source.Lens, [comment, rootPost]);

        expect(result).toHaveLength(1);
        expect(result[0].postId).toBe('comment-pub');
        expect(result[0].isThread).toBe(true);
    });

    test('does not mark a reply to someone else as a thread', () => {
        const alice = author('alice', Source.Lens);
        const bob = author('bob', Source.Lens);
        const rootPost = post(Source.Lens, 'root-pub2', { author: bob });
        const comment = post(Source.Lens, 'comment-pub2', {
            author: alice,
            type: PostType.Comment,
            commentOn: rootPost,
            root: rootPost,
        });
        comment.firstComment = comment;

        const result = mergeThreadPosts(Source.Lens, [comment, rootPost]);

        expect(result[0].isThread).toBeUndefined();
    });
});

describe('mergeThreadPosts — Twitter', () => {
    test('resolves a comment posted ahead of its ancestors into root/commentOn and marks it a thread', () => {
        const rootT = post(Source.Twitter, 'root-t');
        const parentT = post(Source.Twitter, 'parent-t');
        const commentT = post(Source.Twitter, 'comment-t', {
            type: PostType.Comment,
            rootPostId: 'root-t',
            parentPostId: 'parent-t',
        });

        const result = mergeThreadPosts(Source.Twitter, [commentT, parentT, rootT]);

        // The comment's dedup key collides with its root's own key, so it wins the slot
        // (first occurrence) and the standalone root entry is dropped.
        expect(result).toHaveLength(2);
        expect(result[0].postId).toBe('comment-t');
        expect(result[0].isThread).toBe(true);
        expect(result[0].root?.postId).toBe('root-t');
        expect(result[0].commentOn?.postId).toBe('parent-t');
    });

    test('leaves root undefined when the comment directly replies to the root itself', () => {
        const rootT = post(Source.Twitter, 'root-t2');
        const commentT = post(Source.Twitter, 'comment-t2', {
            type: PostType.Comment,
            rootPostId: 'root-t2',
            parentPostId: 'root-t2',
        });

        const result = mergeThreadPosts(Source.Twitter, [commentT, rootT]);

        expect(result).toHaveLength(1);
        expect(result[0].root).toBeUndefined();
        expect(result[0].commentOn?.postId).toBe('root-t2');
    });

    test('dedupes mirrors of the same post', () => {
        const mirrorA = post(Source.Twitter, 'm1', { type: PostType.Mirror });
        const mirrorB = post(Source.Twitter, 'm1', { type: PostType.Mirror });

        expect(mergeThreadPosts(Source.Twitter, [mirrorA, mirrorB])).toHaveLength(1);
    });
});

describe('mergeThreadPosts — Bsky', () => {
    test('resolves root/commentOn and marks a thread when the comment shares its parent author', () => {
        const alice = author('alice', Source.Bsky);
        const rootB = post(Source.Bsky, 'root-b', { author: alice });
        const parentB = post(Source.Bsky, 'parent-b', { author: alice });
        const commentB = post(Source.Bsky, 'comment-b', {
            author: alice,
            type: PostType.Comment,
            rootPostId: 'root-b',
            parentPostId: 'parent-b',
            commentOn: parentB,
        });

        const result = mergeThreadPosts(Source.Bsky, [commentB, parentB, rootB]);

        expect(result).toHaveLength(2);
        expect(result[0].postId).toBe('comment-b');
        expect(result[0].isThread).toBe(true);
        expect(result[0].root?.postId).toBe('root-b');
        expect(result[0].commentOn?.postId).toBe('parent-b');
    });

    test('does not mark a reply to a different author as a thread', () => {
        const alice = author('alice', Source.Bsky);
        const bob = author('bob', Source.Bsky);
        const rootB = post(Source.Bsky, 'root-b2', { author: bob });
        const parentB = post(Source.Bsky, 'parent-b2', { author: bob });
        const commentB = post(Source.Bsky, 'comment-b2', {
            author: alice,
            type: PostType.Comment,
            rootPostId: 'root-b2',
            parentPostId: 'parent-b2',
            commentOn: parentB,
        });

        const result = mergeThreadPosts(Source.Bsky, [commentB, parentB, rootB]);

        expect(result.find((p) => p.postId === 'comment-b2')?.isThread).toBeUndefined();
    });
});

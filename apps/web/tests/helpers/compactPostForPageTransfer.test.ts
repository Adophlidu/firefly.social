import { Source } from '@dimensiondev/enums';
import { describe, expect, it } from 'vitest';

import { compactPostForPageTransfer, compactPostsForPageTransfer } from '#/helpers/compactPostForPageTransfer.js';
import type { Post } from '#/providers/types/SocialMedia.js';

function createPost(overrides: Partial<Post> = {}): Post {
    return {
        postId: 'post-1',
        source: Source.Farcaster,
        author: {
            profileId: 'author-1',
            handle: 'author',
            displayName: 'Author',
            bio: 'Long author bio',
        },
        metadata: {
            content: {
                content: 'Post body',
            },
        },
        root: {
            postId: 'root-post',
            source: Source.Farcaster,
            author: { profileId: 'root-author', bio: 'Root author bio' },
            commentOn: { postId: 'nested-post' } as Post,
        } as Post,
        commentOn: {
            postId: 'parent-post',
            source: Source.Farcaster,
            author: { profileId: 'parent-author', bio: 'Parent author bio' },
            root: { postId: 'nested-root' } as Post,
        } as Post,
        ...overrides,
    } as Post;
}

describe('compactPostForPageTransfer', () => {
    it('keeps one level of thread context but drops bios and deeper nesting', () => {
        const compact = compactPostForPageTransfer(createPost());

        expect(compact.author.bio).toBeUndefined();
        expect(compact.metadata.content?.content).toBe('Post body');

        // root/commentOn survive (PostRoot/PostParent render them on comment posts)
        expect(compact.root?.postId).toBe('root-post');
        expect(compact.commentOn?.postId).toBe('parent-post');

        // but their own nesting and bios are stripped
        expect(compact.root?.commentOn).toBeUndefined();
        expect(compact.root?.author.bio).toBeUndefined();
        expect(compact.commentOn?.root).toBeUndefined();
        expect(compact.commentOn?.author.bio).toBeUndefined();
    });

    it('shares one compacted author instance across posts by the same author', () => {
        const posts = compactPostsForPageTransfer([
            createPost({ postId: 'a' }),
            createPost({ postId: 'b', author: createPost().author }),
        ]);

        expect(posts[0]?.author).toBe(posts[1]?.author);
    });

    it('removes viewer state from the post and nested renderable entities', () => {
        const compact = compactPostForPageTransfer(
            createPost({
                author: { ...createPost().author, viewerContext: { following: true } },
                channel: {
                    blocked: true,
                    canJoin: true,
                    id: 'channel',
                    imageUrl: '',
                    isMember: true,
                    name: 'Channel',
                    parentUrl: '',
                    source: Source.Farcaster,
                    timestamp: 0,
                    url: '',
                    followerCount: 0,
                },
                hasBookmarked: true,
                hasLiked: true,
                hasMirrored: true,
                poll: {
                    durationSeconds: 0,
                    id: 'poll',
                    options: [{ id: 'option', isVoted: true, label: 'Option' }],
                    source: Source.Farcaster,
                    strategies: [] as never,
                    type: 'single' as never,
                },
                quoteOn: createPost({
                    author: { ...createPost().author, viewerContext: { following: true } },
                    hasLiked: true,
                    postId: 'quote',
                }),
            }),
        );

        expect(compact.hasBookmarked).toBeUndefined();
        expect(compact.hasLiked).toBeUndefined();
        expect(compact.hasMirrored).toBeUndefined();
        expect(compact.author.viewerContext).toBeUndefined();
        expect(compact.channel?.blocked).toBeUndefined();
        expect(compact.channel?.canJoin).toBeUndefined();
        expect(compact.channel?.isMember).toBeUndefined();
        expect(compact.poll?.options[0]?.isVoted).toBeUndefined();
        expect(compact.quoteOn?.hasLiked).toBeUndefined();
        expect(compact.quoteOn?.author.viewerContext).toBeUndefined();
    });
});

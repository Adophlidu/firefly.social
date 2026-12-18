import { Source } from '@dimensiondev/enums';
import { afterEach, describe, expect, it } from 'vitest';

import { queryClient } from '#/configs/queryClient.js';
import { followingQueryKeys } from '#/helpers/followingQueryKeys.js';
import { patchPostQueryData } from '#/helpers/patchPostQueryData.js';
import { type Post, ProfileStatus } from '#/providers/types/SocialMedia.js';

function createPost(postId: string, overrides: Partial<Post> = {}): Post {
    return {
        publicationId: postId,
        postId,
        source: Source.Twitter,
        author: {
            profileId: `author-${postId}`,
            profileSource: Source.Twitter,
            source: Source.Twitter,
            displayName: `Author ${postId}`,
            handle: `author_${postId}`,
            fullHandle: `author_${postId}`,
            pfp: '',
            followerCount: 0,
            followingCount: 0,
            status: ProfileStatus.Active,
            verified: false,
            isProUser: false,
        },
        metadata: {
            locale: 'en',
            content: {
                content: postId,
            },
        },
        ...overrides,
    };
}

afterEach(() => {
    queryClient.clear();
});

describe('patchPostQueryData', () => {
    it('increments and reverses interaction counts once in detail and action caches', () => {
        const keys = [
            [Source.Bsky, 'post-detail', 'target'],
            [Source.Bsky, 'post-detail', 'actions', 'target', false],
        ];
        for (const key of keys) {
            queryClient.setQueryData(key, createPost('target', { source: Source.Bsky }));
        }

        const unrelatedKey = [Source.Bsky, 'post-detail', 'other'];
        queryClient.setQueryData(unrelatedKey, createPost('other', { source: Source.Bsky }));

        for (const delta of [1, -1]) {
            patchPostQueryData(Source.Bsky, 'target', (draft) => {
                draft.stats = {
                    comments: 0,
                    reactions: (draft.stats?.reactions ?? 0) + delta,
                    mirrors: (draft.stats?.mirrors ?? 0) + delta,
                };
            });

            for (const key of keys) {
                expect(queryClient.getQueryData<Post>(key)?.stats).toEqual({
                    comments: 0,
                    reactions: delta === 1 ? 1 : 0,
                    mirrors: delta === 1 ? 1 : 0,
                });
            }
        }

        expect(queryClient.getQueryData<Post>(unrelatedKey)?.stats).toBeUndefined();
    });

    it('patches posts with missing child relations without throwing', () => {
        queryClient.setQueryData([Source.Twitter, 'post-detail', 'root-post'], createPost('root-post'));

        expect(() => {
            patchPostQueryData(Source.Twitter, 'root-post', (draft) => {
                draft.hasMirrored = true;
            });
        }).not.toThrow();

        const detailPost = queryClient.getQueryData<Post>([Source.Twitter, 'post-detail', 'root-post']);
        expect(detailPost?.hasMirrored).toBe(true);
    });

    it('patches nested twitter posts in detail actions and post lists', () => {
        const nestedQuote = createPost('target-quote');
        const nestedMirror = createPost('target-mirror');

        queryClient.setQueryData(
            [Source.Twitter, 'post-detail', 'actions', 'detail-post', false],
            createPost('detail-post', {
                quoteOn: nestedQuote,
                mirrorOn: nestedMirror,
            }),
        );

        queryClient.setQueryData(['posts', Source.Twitter], {
            pages: [
                {
                    data: [
                        createPost('feed-post', {
                            threads: [
                                createPost('thread-post', {
                                    mirrorOn: createPost('target-thread-mirror'),
                                }),
                            ],
                        }),
                    ],
                },
            ],
        });

        patchPostQueryData(
            Source.Twitter,
            (post) => post?.postId?.startsWith('target-') ?? false,
            (draft) => {
                draft.hasMirrored = true;
            },
        );

        const detailPost = queryClient.getQueryData<Post>([
            Source.Twitter,
            'post-detail',
            'actions',
            'detail-post',
            false,
        ]);
        const feedPages = queryClient.getQueryData<{ pages: Array<{ data: Post[] }> }>(['posts', Source.Twitter]);

        expect(detailPost?.quoteOn?.hasMirrored).toBe(true);
        expect(detailPost?.mirrorOn?.hasMirrored).toBe(true);
        expect(feedPages?.pages[0].data[0].threads?.[0].mirrorOn?.hasMirrored).toBe(true);
    });

    it('patches shared post instances in each cache independently', () => {
        const sharedPost = createPost('shared-post');

        queryClient.setQueryData([Source.Twitter, 'post-detail', 'shared-post'], sharedPost);
        queryClient.setQueryData(['posts', Source.Twitter], {
            pages: [
                {
                    data: [sharedPost],
                },
            ],
        });

        patchPostQueryData(Source.Twitter, 'shared-post', (draft) => {
            draft.hasMirrored = true;
        });

        const detailPost = queryClient.getQueryData<Post>([Source.Twitter, 'post-detail', 'shared-post']);
        const feedPages = queryClient.getQueryData<{ pages: Array<{ data: Post[] }> }>(['posts', Source.Twitter]);

        expect(detailPost?.hasMirrored).toBe(true);
        expect(feedPages?.pages[0].data[0].hasMirrored).toBe(true);
    });

    it('patches the following posts timeline', () => {
        const key = followingQueryKeys.posts('scope-1', [Source.Twitter, Source.Farcaster]);
        queryClient.setQueryData(key, { pages: [{ data: [createPost('target'), createPost('other')] }] });

        patchPostQueryData(Source.Twitter, 'target', (draft) => {
            draft.hasLiked = true;
        });

        const feedPages = queryClient.getQueryData<{ pages: Array<{ data: Post[] }> }>(key);
        expect(feedPages?.pages[0].data[0].hasLiked).toBe(true);
        expect(feedPages?.pages[0].data[1].hasLiked).toBeUndefined();
    });

    it('patches every distinct path sharing the same interned post reference while guarding cycles', () => {
        const sharedParent = createPost('shared-parent', { source: Source.Lens });
        const replyA = createPost('reply-a', { source: Source.Lens, commentOn: sharedParent });
        const replyB = createPost('reply-b', { source: Source.Lens, commentOn: sharedParent });

        queryClient.setQueryData(['posts', Source.Lens, 'replies-of', 'alice'], {
            pages: [{ data: [replyA, replyB] }],
        });

        patchPostQueryData(Source.Lens, 'shared-parent', (draft) => {
            draft.isHidden = true;
        });

        const feedPages = queryClient.getQueryData<{ pages: Array<{ data: Post[] }> }>([
            'posts',
            Source.Lens,
            'replies-of',
            'alice',
        ]);
        expect(feedPages?.pages[0].data[0].commentOn?.isHidden).toBe(true);
        expect(feedPages?.pages[0].data[1].commentOn?.isHidden).toBe(true);
    });
});

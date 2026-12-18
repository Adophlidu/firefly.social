import { PostType, Source } from '@dimensiondev/enums';
import { createPageable } from '@dimensiondev/utils/pageable';
import { afterEach, describe, expect, it } from 'vitest';

import { queryClient } from '#/configs/queryClient.js';
import { shouldNavBackAfterDeletePost } from '#/hooks/useDeletePost.js';
import type { Post } from '#/providers/types/SocialMedia.js';

function createPost(postId: string, overrides: Partial<Post> = {}): Post {
    return {
        publicationId: postId,
        postId,
        slug: `slug-${postId}`,
        source: Source.Lens,
        type: PostType.Post,
        timestamp: 1,
        ...overrides,
    } as Post;
}

afterEach(() => {
    queryClient.clear();
});

describe('shouldNavBackAfterDeletePost', () => {
    it('navigates back when deleting a standalone root post on its own detail page', () => {
        const root = createPost('p1', { timestamp: 1 });
        queryClient.setQueryData([Source.Lens, 'post-detail', 'slug-p1'], root);

        expect(shouldNavBackAfterDeletePost('/post/lens/slug-p1', Source.Lens, root)).toBe(true);
    });

    it('matches by postId or slug when detail cache is absent', () => {
        const root = createPost('p1', { slug: 'custom-slug' });

        expect(shouldNavBackAfterDeletePost('/post/lens/p1', Source.Lens, root)).toBe(true);
        expect(shouldNavBackAfterDeletePost('/post/lens/custom-slug', Source.Lens, root)).toBe(true);
        expect(shouldNavBackAfterDeletePost('/post/lens/other-slug', Source.Lens, root)).toBe(false);
    });

    it('stays on detail page when deleting the root of a multi-post thread', () => {
        const p1 = createPost('p1', { timestamp: 1 });
        const p2 = createPost('p2', { type: PostType.Comment, timestamp: 2 });
        const p3 = createPost('p3', { type: PostType.Comment, timestamp: 3 });

        queryClient.setQueryData([Source.Lens, 'post-detail', 'slug-p1'], p1);
        queryClient.setQueryData([Source.Lens, 'post-thread', 'slug-p1'], createPageable([p2, p3], undefined));

        expect(shouldNavBackAfterDeletePost('/post/lens/slug-p1', Source.Lens, p1)).toBe(false);
    });

    it('stays on detail page when deleting a parent or ancestor post while viewing a child post', () => {
        const p1 = createPost('p1', { timestamp: 1 });
        const p2AsPostType = createPost('p2', { type: PostType.Post, timestamp: 2 });
        const p3 = createPost('p3', { type: PostType.Comment, timestamp: 3 });

        queryClient.setQueryData([Source.Lens, 'post-detail', 'slug-p3'], p3);

        expect(shouldNavBackAfterDeletePost('/post/lens/slug-p3', Source.Lens, p1)).toBe(false);
        expect(shouldNavBackAfterDeletePost('/post/lens/slug-p3', Source.Lens, p2AsPostType)).toBe(false);
    });

    it('stays on detail page when deleting a middle comment post on its own detail page', () => {
        const p1 = createPost('p1', { timestamp: 1 });
        const p2 = createPost('p2', { type: PostType.Comment, timestamp: 2 });
        const p3 = createPost('p3', { type: PostType.Comment, timestamp: 3 });

        queryClient.setQueryData([Source.Lens, 'post-detail', 'slug-p2'], p2);
        queryClient.setQueryData([Source.Lens, 'post-thread', 'slug-p2'], createPageable([p1, p3], undefined));

        expect(shouldNavBackAfterDeletePost('/post/lens/slug-p2', Source.Lens, p2)).toBe(false);
    });

    it('does not navigate back on non-detail routes', () => {
        const root = createPost('p1');

        expect(shouldNavBackAfterDeletePost('/profile/lens/alice', Source.Lens, root)).toBe(false);
        expect(shouldNavBackAfterDeletePost('/', Source.Lens, root)).toBe(false);
    });
});

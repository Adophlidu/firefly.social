import { PostType, Source } from '@dimensiondev/enums';
import { createPageable } from '@dimensiondev/utils/pageable';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { queryClient } from '#/configs/queryClient.js';
import { SetQueryDataForDeletePost } from '#/decorators/SetQueryDataForDeletePost.js';
import type { Post, Provider } from '#/providers/types/SocialMedia.js';
import type { ClassType } from '#/types/utility.js';

function createPost(postId: string, overrides: Partial<Post> = {}): Post {
    return {
        publicationId: postId,
        postId,
        source: Source.Lens,
        type: PostType.Post,
        isHidden: false,
        ...overrides,
    } as Post;
}

function createDecoratedProvider(deleteImpl: (postId: string) => Promise<boolean>) {
    class MockLensProvider {
        async deletePost(postId: string) {
            return deleteImpl(postId);
        }
    }
    const Decorated = SetQueryDataForDeletePost(Source.Lens)(MockLensProvider as unknown as ClassType<Provider>);
    return new Decorated() as Pick<Provider, 'deletePost'>;
}

afterEach(() => {
    queryClient.clear();
});

describe('SetQueryDataForDeletePost', () => {
    it('removes deleted post from feeds and marks detail, thread, and nested references hidden', async () => {
        const p1 = createPost('p1');
        const p2 = createPost('p2', { type: PostType.Comment, commentOn: p1 });
        const p2Mirror = createPost('p2', { publicationId: 'p2-mirror', type: PostType.Mirror });
        const p3 = createPost('p3', { type: PostType.Comment, root: p1, commentOn: p2 });

        queryClient.setQueryData(['posts', Source.Lens, 'replies-of', 'alice'], {
            pages: [{ data: [p2, p2Mirror, p3] }],
            pageParams: [''],
        });
        queryClient.setQueryData([Source.Lens, 'post-detail', 'slug-p2'], p2);
        queryClient.setQueryData([Source.Lens, 'post-thread', 'slug-p1'], createPageable([p2, p3], undefined));

        const provider = createDecoratedProvider(vi.fn().mockResolvedValue(true));
        await provider.deletePost('p2');

        const replies = queryClient.getQueryData<{ pages: Array<{ data: Post[] }> }>([
            'posts',
            Source.Lens,
            'replies-of',
            'alice',
        ]);
        expect(replies?.pages[0].data.map((p) => p.postId)).toEqual(['p3']);
        expect(replies?.pages[0].data[0].commentOn?.isHidden).toBe(true);

        const detail = queryClient.getQueryData<Post>([Source.Lens, 'post-detail', 'slug-p2']);
        expect(detail?.isHidden).toBe(true);

        const thread = queryClient.getQueryData<{ data: Post[] }>([Source.Lens, 'post-thread', 'slug-p1']);
        expect(thread?.data.map((p) => [p.postId, p.isHidden])).toEqual([
            ['p2', true],
            ['p3', false],
        ]);
        expect(thread?.data[1].commentOn?.isHidden).toBe(true);
    });

    it('leaves caches untouched when deletePost returns false', async () => {
        const p2 = createPost('p2', { type: PostType.Comment });
        queryClient.setQueryData(['posts', Source.Lens, 'replies-of', 'alice'], {
            pages: [{ data: [p2] }],
            pageParams: [''],
        });
        queryClient.setQueryData([Source.Lens, 'post-detail', 'slug-p2'], p2);

        const provider = createDecoratedProvider(vi.fn().mockResolvedValue(false));
        await provider.deletePost('p2');

        const replies = queryClient.getQueryData<{ pages: Array<{ data: Post[] }> }>([
            'posts',
            Source.Lens,
            'replies-of',
            'alice',
        ]);
        expect(replies?.pages[0].data).toHaveLength(1);
        expect(queryClient.getQueryData<Post>([Source.Lens, 'post-detail', 'slug-p2'])?.isHidden).toBe(false);
    });
});

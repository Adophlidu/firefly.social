import { NotImplementedError } from '@dimensiondev/utils/error';
import { createIndicator, createPageable } from '@dimensiondev/utils/pageable';
import { describe, expect, it, vi } from 'vitest';

import { AddLikeStatusToTwitterPosts } from '#/decorators/AddLikeStatusToTwitterPosts.js';
import type { Post, Provider } from '#/providers/types/SocialMedia.js';
import type { ClassType } from '#/types/utility.js';

vi.mock('#/providers/twitter/SessionHolder.js', () => ({
    twitterSessionHolder: { session: { profileId: 'me' } },
}));
vi.mock('#/store/useTwitterLikeStore.js', () => ({
    useTwitterLikeStore: {
        getState: () => ({ isLiked: (profileId: string, postId: string) => profileId === 'me' && postId === 'liked' }),
    },
}));

function createPost(postId: string) {
    return { postId } as Post;
}

class FakeProvider {
    async discoverPostsById() {
        return createPageable([createPost('liked'), createPost('other')], createIndicator());
    }

    getPostById(): Promise<Post> {
        throw new NotImplementedError();
    }
}

AddLikeStatusToTwitterPosts()(FakeProvider as unknown as ClassType<Provider>);

const provider = new FakeProvider() as unknown as Pick<Provider, 'discoverPostsById' | 'getPostById'>;

describe('AddLikeStatusToTwitterPosts', () => {
    it('adds like status to the following timeline', async () => {
        const result = await provider.discoverPostsById('me');

        expect(result.data.map((post) => post.hasLiked)).toEqual([true, false]);
    });

    it('keeps a synchronous NotImplementedError synchronous for the provider proxy', () => {
        expect(() => provider.getPostById('any')).toThrow(NotImplementedError);
    });
});

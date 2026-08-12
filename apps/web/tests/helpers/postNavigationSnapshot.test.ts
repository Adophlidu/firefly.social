import { Source } from '@dimensiondev/enums';
import { afterEach, describe, expect, it } from 'vitest';

import {
    clearPostNavigationSnapshot,
    getPostNavigationSnapshot,
    setPostNavigationSnapshot,
} from '#/helpers/postNavigationSnapshot.js';
import type { Post } from '#/providers/types/SocialMedia.js';

const POST = {
    source: Source.Farcaster,
    postId: 'post-1',
} as Post;

describe('postNavigationSnapshot', () => {
    afterEach(() => clearPostNavigationSnapshot(POST));

    it('keeps the post selected for navigation', () => {
        setPostNavigationSnapshot(POST);

        expect(getPostNavigationSnapshot()).toBe(POST);
    });

    it('only clears the matching navigation', () => {
        setPostNavigationSnapshot(POST);
        clearPostNavigationSnapshot({ source: Source.Farcaster, postId: 'post-2' });

        expect(getPostNavigationSnapshot()).toBe(POST);

        clearPostNavigationSnapshot(POST);
        expect(getPostNavigationSnapshot()).toBeUndefined();
    });
});

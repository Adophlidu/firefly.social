import { PostType } from '@dimensiondev/enums';
import { describe, expect, test } from 'vitest';

import { getPostDedupeKey } from '#/helpers/getPostDedupeKey.js';
import type { Post, Profile } from '#/providers/types/SocialMedia.js';

function post(overrides: Partial<Post>) {
    return { postId: 'p1', ...overrides } as Post;
}

describe('getPostDedupeKey', () => {
    test('uses the post id for a plain post', () => {
        expect(getPostDedupeKey(post({ type: PostType.Post }))).toBe('p1');
    });

    test('suffixes a mirror post', () => {
        expect(getPostDedupeKey(post({ type: PostType.Mirror }))).toBe('p1:mirror');
    });

    test('suffixes a post that carries mirrors', () => {
        expect(getPostDedupeKey(post({ mirrors: [{} as Profile] }))).toBe('p1:mirror');
    });
});

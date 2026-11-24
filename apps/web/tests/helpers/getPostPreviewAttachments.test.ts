import { AttachmentType, Source } from '@dimensiondev/enums';
import { describe, expect, it } from 'vitest';

import { createDummyPost } from '#/helpers/createDummyPost.js';
import { hasPostImageAttachments } from '#/helpers/getPostPreviewAttachments.js';
import type { Post } from '#/providers/types/SocialMedia.js';

function withAttachments(types: AttachmentType[]): Post {
    const post = createDummyPost(Source.Farcaster, 'hello');
    return {
        ...post,
        metadata: {
            ...post.metadata,
            content: { content: 'hello', attachments: types.map((type) => ({ type, uri: 'https://x.test/a' })) },
        },
    };
}

describe('hasPostImageAttachments', () => {
    it('is true for images and gifs', () => {
        expect(hasPostImageAttachments(withAttachments([AttachmentType.Image]))).toBe(true);
        expect(hasPostImageAttachments(withAttachments([AttachmentType.AnimatedGif]))).toBe(true);
    });

    it('is false without image attachments', () => {
        expect(hasPostImageAttachments(withAttachments([]))).toBe(false);
        expect(hasPostImageAttachments(withAttachments([AttachmentType.Video, AttachmentType.Audio]))).toBe(false);
    });
});

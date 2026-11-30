import { AttachmentType, Source } from '@dimensiondev/enums';
import { describe, expect, it } from 'vitest';

import { getPostMediaLinks, isVideoPlayerLink } from '#/helpers/getPostMediaLinks.js';
import type { Attachment, Post } from '#/providers/types/SocialMedia.js';

const YOUTUBE = 'https://www.youtube.com/watch?v=AUp2CKoLQ9w';
const SPOTIFY = 'https://open.spotify.com/track/abc';
const IMAGE: Attachment = { type: AttachmentType.Image, uri: 'https://example.com/a.png' };

function createPost(source: Post['source'], urls: string[], attachments: Attachment[] = []) {
    return {
        source,
        metadata: { locale: 'en', content: { content: '', oembedUrl: urls.at(-1), oembedUrls: urls, attachments } },
    } satisfies Pick<Post, 'metadata' | 'source'>;
}

describe('isVideoPlayerLink', () => {
    it.each([
        YOUTUBE,
        'https://youtu.be/AUp2CKoLQ9w',
        'https://m.youtube.com/shorts/abc',
        'https://www.tiktok.com/@user/video/123',
        'https://www.twitch.tv/somechannel',
        'https://kick.com/somechannel',
    ])('accepts %s', (url) => {
        expect(isVideoPlayerLink(url)).toBe(true);
    });

    it.each([SPOTIFY, 'https://www.youtube.com/@channel', 'https://www.tiktok.com/@user', 'https://example.com/v'])(
        'rejects %s',
        (url) => {
            expect(isVideoPlayerLink(url)).toBe(false);
        },
    );
});

describe('getPostMediaLinks', () => {
    it('joins a video link with an image', () => {
        const post = createPost(Source.Farcaster, [YOUTUBE], [IMAGE]);
        expect(getPostMediaLinks(post, [IMAGE])).toEqual({ queryUrls: [YOUTUBE], mediaUrls: [YOUTUBE] });
    });

    it('leaves a lone video link as a link card', () => {
        const post = createPost(Source.Farcaster, [YOUTUBE]);
        expect(getPostMediaLinks(post, []).mediaUrls).toEqual([]);
    });

    it('keeps audio players out of the media', () => {
        const post = createPost(Source.Farcaster, [SPOTIFY], [IMAGE]);
        expect(getPostMediaLinks(post, [IMAGE]).mediaUrls).toEqual([]);
    });

    it('queries every url on multi-embed sources', () => {
        const urls = [SPOTIFY, YOUTUBE, 'https://youtu.be/xyz'];
        const post = createPost(Source.Farcaster, urls);
        expect(getPostMediaLinks(post, [])).toEqual({ queryUrls: urls, mediaUrls: urls.slice(1) });
    });

    it('follows PostLinks and skips the single link when a poll owns it', () => {
        const post = createPost(Source.Lens, [YOUTUBE], [IMAGE]);
        expect(getPostMediaLinks(post, [IMAGE], { hasPoll: true }).mediaUrls).toEqual([]);
    });
});

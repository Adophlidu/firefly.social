import { expect, test } from './fixtures';
import { X_GIF_POST_ID, X_VIDEO_POST_ID } from './server-mock/fixtures.mjs';
import { requireServerMock } from './takes';

/**
 * FW-8447: `video.twimg.com` returns 403 Forbidden whenever a non-X `Referer` header is sent.
 * The document keeps `<meta name="referrer" content="strict-origin-when-cross-origin">` (required
 * by Google One Tap and cross-origin embeds), so `HlsPlayer` must strip `Referer` for
 * `video.twimg.com` media requests on its own.
 */

const POSTER_IMAGE =
    'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';

// Minimal 16x16 VP8 WebM clip (381 bytes) decodable by Chromium on all platforms.
const TINY_VIDEO_BUFFER = Buffer.from(
    'GkXfo59ChoEBQveBAULygQRC84EIQoKEd2VibUKHgQRChYECGFOAZwEAAAAAAAFNEU2bdLlNu4tTq4QVSalmU6yBbk27i1OrhBZUrmtTrIGTTbuLU6uEH0O2dVOsgcFNu4xTq4QcU7trU6yCATvsrgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAVSalmoCrXsYMPQkBEiYQ/gAAATYCGQ2hyb21lV0GGQ2hyb21lFlSua6mup9eBAXPFh/aj/L2UrnaDgQFV7oEBhoVWX1ZQOOCKsIEQuoEQU8CBAR9DtnUBAAAAAAAAbueBAKDpob6BAAAA8AIAnQEqEAAQAAAHCIWFiJmEiAEkEBOtUB/AH9AQam2w/vDxq//bg/lSGmf/bhH/+c8lXG1zv/zksHWhpqak7oEBpZ8QAgCdASoQABAAAAcIhYWImYSIASQQAGBrAP7/uoMAHFO7a427i7OBALeG94EB8YHB',
    'base64',
);

const MASTER_M3U8 = [
    '#EXTM3U',
    '#EXT-X-VERSION:3',
    '#EXT-X-STREAM-INF:BANDWIDTH=64000,CODECS="mp4a.40.2"',
    '/ext_tw_video/2123416405316194304/pu/pl/variant.m3u8',
].join('\n');

const VARIANT_M3U8 = [
    '#EXTM3U',
    '#EXT-X-VERSION:3',
    '#EXT-X-TARGETDURATION:1',
    '#EXT-X-MEDIA-SEQUENCE:0',
    '#EXT-X-PLAYLIST-TYPE:VOD',
    '#EXTINF:0.023,',
    '/ext_tw_video/2123416405316194304/pu/vid/seg0.ts',
    '#EXT-X-ENDLIST',
].join('\n');

// Minimal 3-packet (564-byte) synthetic MPEG-TS segment (PAT + PMT + 1 silent AAC frame).
const TINY_TS_BUFFER = Buffer.from(
    'R0AAEAAAsA0AAcEAAAAB8AAqsQSy//////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////9HUAAQAAKwEgABwQAA4QDwAA/hAPAAtpvA2f///////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////0dBADCcAP//////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////AAABwAAVgIAFIQABAAH/8VBAAb/8ARggBwAA',
    'base64',
);

function createTwitterPost(postId: string, content: string, attachment: Record<string, unknown>) {
    return {
        publicationId: postId,
        postId,
        type: 'Post',
        source: 'Twitter',
        author: {
            profileId: '3143055289',
            displayName: 'AinuxA',
            handle: 'AinuxA',
            fullHandle: 'AinuxA',
            pfp: POSTER_IMAGE,
            source: 'Twitter',
            followerCount: 0,
            followingCount: 0,
            status: 'active',
            verified: false,
        },
        stats: { reactions: 0, comments: 0, mirrors: 0, quotes: 0, views: 12 },
        timestamp: Date.now() - 60_000,
        metadata: {
            locale: 'en',
            content: {
                content,
                asset: attachment,
                attachments: [attachment],
            },
        },
    };
}

test.beforeEach(requireServerMock);

test('X animated GIF on video.twimg.com loads without Referer while keeping document referrer policy', async ({
    page,
}) => {
    const gifUrl = 'https://video.twimg.com/tweet_video/HY7ZN8paUAAxD1l.mp4';
    const twimgRequests: Array<{ url: string; referer: string | undefined; status: number }> = [];

    await page.route('https://nitter.r2d2.to/**', (route) =>
        route.fulfill({ status: 500, json: { code: -1, error: 'hermetic: force official fallback' } }),
    );
    await page.route(`**/api/twitter/${X_GIF_POST_ID}`, (route) =>
        route.fulfill({
            json: {
                success: true,
                data: createTwitterPost(X_GIF_POST_ID, 'GM', {
                    type: 'AnimatedGif',
                    uri: gifUrl,
                    coverUri: POSTER_IMAGE,
                    width: 400,
                    height: 302,
                }),
            },
        }),
    );
    await page.route('https://video.twimg.com/**', (route) => {
        const headers = route.request().headers();
        const referer = headers.referer;
        if (referer) {
            twimgRequests.push({ url: route.request().url(), referer, status: 403 });
            return route.fulfill({ status: 403, body: 'Forbidden' });
        }
        twimgRequests.push({ url: route.request().url(), referer, status: 200 });
        return route.fulfill({
            status: 200,
            contentType: 'video/webm',
            headers: {
                'access-control-allow-origin': headers.origin ?? '*',
            },
            body: TINY_VIDEO_BUFFER,
        });
    });

    await page.goto(`/post/x/${X_GIF_POST_ID}`);

    // Document meta referrer stays strict-origin-when-cross-origin for Google One Tap and embeds.
    await expect(page.locator('meta[name="referrer"]')).toHaveAttribute('content', 'strict-origin-when-cross-origin');

    const video = page.locator('video').first();
    await expect(video).toBeVisible({ timeout: 30_000 });

    await expect
        .poll(() => twimgRequests.length, { message: 'expected a request to video.twimg.com', timeout: 20_000 })
        .toBeGreaterThan(0);

    expect(twimgRequests.every((r) => r.url === gifUrl && r.referer === undefined && r.status === 200)).toBe(true);

    await expect
        .poll(
            () =>
                video.evaluate((el: HTMLVideoElement) => ({
                    hasMetadata: el.readyState >= 1,
                    width: el.videoWidth,
                    isBlobSrc: el.currentSrc.startsWith('blob:'),
                })),
            {
                message: 'GIF video metadata did not load via blob URL',
                timeout: 20_000,
            },
        )
        .toEqual({ hasMetadata: true, width: 16, isBlobSrc: true });

    await expect(page.getByText('Streaming Error')).toHaveCount(0);
});

test('X HLS video on video.twimg.com fetches master playlist without Referer', async ({ page }) => {
    const m3u8Url = 'https://video.twimg.com/ext_tw_video/2123416405316194304/pu/pl/pvwUjJsRUCMhu6O1.m3u8?tag=12';
    const twimgRequests: Array<{ url: string; referer: string | undefined; status: number }> = [];

    await page.route('https://nitter.r2d2.to/**', (route) =>
        route.fulfill({ status: 500, json: { code: -1, error: 'hermetic: force official fallback' } }),
    );
    await page.route(`**/api/twitter/${X_VIDEO_POST_ID}`, (route) =>
        route.fulfill({
            json: {
                success: true,
                data: createTwitterPost(X_VIDEO_POST_ID, 'Video test', {
                    type: 'Video',
                    uri: m3u8Url,
                    coverUri: POSTER_IMAGE,
                    width: 480,
                    height: 270,
                }),
            },
        }),
    );
    await page.route('https://video.twimg.com/**', (route) => {
        const requestUrl = route.request().url();
        const headers = route.request().headers();
        const referer = headers.referer;
        if (referer) {
            twimgRequests.push({ url: requestUrl, referer, status: 403 });
            return route.fulfill({ status: 403, body: 'Forbidden' });
        }
        twimgRequests.push({ url: requestUrl, referer, status: 200 });
        const corsHeaders = { 'access-control-allow-origin': headers.origin ?? '*' };
        if (requestUrl.endsWith('.ts')) {
            return route.fulfill({
                status: 200,
                contentType: 'video/mp2t',
                headers: corsHeaders,
                body: TINY_TS_BUFFER,
            });
        }
        return route.fulfill({
            status: 200,
            contentType: 'application/x-mpegURL',
            headers: corsHeaders,
            body: requestUrl.includes('variant.m3u8') ? VARIANT_M3U8 : MASTER_M3U8,
        });
    });

    await page.goto(`/post/x/${X_VIDEO_POST_ID}`);

    const video = page.locator('video').first();
    await expect(video).toBeVisible({ timeout: 30_000 });

    await expect
        .poll(() => twimgRequests.map((r) => r.url), {
            message: 'expected master playlist, variant playlist, and segment requests to video.twimg.com',
            timeout: 20_000,
        })
        .toEqual(
            expect.arrayContaining([
                m3u8Url,
                'https://video.twimg.com/ext_tw_video/2123416405316194304/pu/pl/variant.m3u8',
                'https://video.twimg.com/ext_tw_video/2123416405316194304/pu/vid/seg0.ts',
            ]),
        );

    expect(twimgRequests.every((r) => r.referer === undefined && r.status === 200)).toBe(true);
    await expect(page.getByText('Streaming Error')).toHaveCount(0);
});

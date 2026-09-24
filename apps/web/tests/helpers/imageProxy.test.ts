import { describe, expect, test } from 'vitest';

import { parseImageProxyContentType, parseImageProxyUrl } from '#/helpers/imageProxy.js';

describe('parseImageProxyUrl', () => {
    test('accepts the Polymarket upload bucket', () => {
        const url = parseImageProxyUrl('https://polymarket-upload.s3.us-east-2.amazonaws.com/some-market.png');
        expect(url?.hostname).toBe('polymarket-upload.s3.us-east-2.amazonaws.com');
    });

    test('accepts team logos on wikimedia', () => {
        expect(parseImageProxyUrl('https://upload.wikimedia.org/wikipedia/en/a/b/Team.png')).not.toBeNull();
    });

    test('accepts Twemoji PNGs on jsdelivr', () => {
        expect(
            parseImageProxyUrl('https://cdn.jsdelivr.net/gh/twitter/twemoji@14.0.2/assets/72x72/1f600.png'),
        ).not.toBeNull();
    });

    test('accepts stamp and media avatars', () => {
        expect(parseImageProxyUrl('https://stamp.firefly.land/avatar/lens/0x01?s=240')).not.toBeNull();
        expect(parseImageProxyUrl('https://stamp-dev.firefly.land/avatar/firefly/123?s=240')).not.toBeNull();
        expect(parseImageProxyUrl('https://media.firefly.land/lens/abc.png')).not.toBeNull();
    });

    test('rejects a missing or malformed url', () => {
        expect(parseImageProxyUrl(null)).toBeNull();
        expect(parseImageProxyUrl('')).toBeNull();
        expect(parseImageProxyUrl('not a url')).toBeNull();
        expect(parseImageProxyUrl('/api/health')).toBeNull();
    });

    test('rejects non-https schemes', () => {
        expect(parseImageProxyUrl('http://stamp.firefly.land/avatar/lens/0x01')).toBeNull();
        expect(parseImageProxyUrl('ftp://stamp.firefly.land/avatar/lens/0x01')).toBeNull();
        expect(parseImageProxyUrl('file:///etc/passwd')).toBeNull();
    });

    test('rejects hosts that are not allow-listed', () => {
        expect(parseImageProxyUrl('https://evil.example/x.png')).toBeNull();
        expect(parseImageProxyUrl('https://169.254.169.254/latest/meta-data/')).toBeNull();
        expect(parseImageProxyUrl('https://localhost/x.png')).toBeNull();
        expect(parseImageProxyUrl('https://firefly.land/x.png')).toBeNull();
    });

    test('rejects look-alike hosts (prefix, suffix, subdomain)', () => {
        expect(parseImageProxyUrl('https://stamp.firefly.land.evil.example/x.png')).toBeNull();
        expect(parseImageProxyUrl('https://evil.stamp.firefly.land/x.png')).toBeNull();
        expect(parseImageProxyUrl('https://xcdn.jsdelivr.net/x.png')).toBeNull();
    });

    test('rejects userinfo in the url', () => {
        expect(parseImageProxyUrl('https://user:pass@stamp.firefly.land/avatar/lens/0x01')).toBeNull();
        expect(parseImageProxyUrl('https://stamp.firefly.land@evil.example/x.png')).toBeNull();
    });

    test('rejects an explicit port', () => {
        expect(parseImageProxyUrl('https://stamp.firefly.land:8443/avatar/lens/0x01')).toBeNull();
    });
});

describe('parseImageProxyContentType', () => {
    test('returns the media type for allowed raster images', () => {
        expect(parseImageProxyContentType('image/png')).toBe('image/png');
        expect(parseImageProxyContentType('image/jpeg')).toBe('image/jpeg');
        expect(parseImageProxyContentType('image/webp')).toBe('image/webp');
        expect(parseImageProxyContentType('image/gif')).toBe('image/gif');
        expect(parseImageProxyContentType('image/avif')).toBe('image/avif');
    });

    test('strips parameters and normalizes case', () => {
        expect(parseImageProxyContentType('image/PNG; charset=binary')).toBe('image/png');
        expect(parseImageProxyContentType('  image/webp ;q=1')).toBe('image/webp');
    });

    test('rejects svg and other non-raster or non-image types', () => {
        expect(parseImageProxyContentType('image/svg+xml')).toBeNull();
        expect(parseImageProxyContentType('image/svg+xml; charset=utf-8')).toBeNull();
        expect(parseImageProxyContentType('text/html')).toBeNull();
        expect(parseImageProxyContentType('application/octet-stream')).toBeNull();
        expect(parseImageProxyContentType('image/x-icon')).toBeNull();
    });

    test('rejects a missing header', () => {
        expect(parseImageProxyContentType(null)).toBeNull();
        expect(parseImageProxyContentType('')).toBeNull();
    });
});

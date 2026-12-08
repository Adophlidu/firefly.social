import { describe, expect, test, vi } from 'vitest';

import { resolveAnnouncementLink } from '#/helpers/resolveAnnouncementLink.js';

vi.mock('@dimensiondev/envs/web', () => ({ SITE_URL: 'https://staging.firefly.social' }));

describe('resolveAnnouncementLink', () => {
    test('keeps Firefly site links inside the app', () => {
        expect(resolveAnnouncementLink('https://firefly.social/example?a=1#b')).toEqual({
            kind: 'internal',
            path: '/example?a=1#b',
        });
        expect(resolveAnnouncementLink('https://www.firefly.social/x')).toEqual({ kind: 'internal', path: '/x' });
        // The current deployment's own host.
        expect(resolveAnnouncementLink('https://staging.firefly.social/y')).toEqual({ kind: 'internal', path: '/y' });
    });

    test('opens other http(s) links externally', () => {
        expect(resolveAnnouncementLink('https://example.com/post')).toEqual({
            kind: 'external',
            url: 'https://example.com/post',
        });
        // Other Firefly-owned hosts (media, docs) are not app routes.
        expect(resolveAnnouncementLink('https://media.firefly.land/a.png')).toEqual({
            kind: 'external',
            url: 'https://media.firefly.land/a.png',
        });
    });

    test('rejects missing, relative and non-http links', () => {
        expect(resolveAnnouncementLink(undefined)).toBeNull();
        expect(resolveAnnouncementLink('')).toBeNull();
        expect(resolveAnnouncementLink('/example')).toBeNull();
        expect(resolveAnnouncementLink('javascript:alert(1)')).toBeNull();
    });
});

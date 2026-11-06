import { describe, expect, it } from 'vitest';

import { buildDownloadAppLink } from '#/helpers/downloadAppLink.js';

describe('buildDownloadAppLink', () => {
    it('puts the canonical URL of the page in $deeplink_path', () => {
        expect(buildDownloadAppLink('/profile/bsky/handle.example')).toBe(
            'https://5euxu.app.link/PHvNiyVemIb?$deeplink_path=https%3A%2F%2Ffirefly.social%2Fprofile%2Fbsky%2Fhandle.example',
        );
    });

    it('keeps the query string of the page and URL-encodes it', () => {
        const link = buildDownloadAppLink('/post/ff_123?s=bsky');
        const target = new URL(link).searchParams.get('$deeplink_path');
        expect(target).toBe('https://firefly.social/post/ff_123?s=bsky');
    });
});

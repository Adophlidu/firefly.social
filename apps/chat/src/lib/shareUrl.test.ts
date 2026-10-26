import { SITE_URL_OFFICIAL } from '@dimensiondev/constants/static';
import { describe, expect, it } from 'vitest';

import { buildPublicShareUrl } from '#/lib/shareUrl.js';

describe('buildPublicShareUrl', () => {
    it('uses the official host /chat/share path', () => {
        expect(buildPublicShareUrl('kJ3nShareIdxxxxxxxxxx')).toBe(
            `${SITE_URL_OFFICIAL}/chat/share/kJ3nShareIdxxxxxxxxxx`,
        );
    });

    it('encodes the share id', () => {
        expect(buildPublicShareUrl('a/b')).toBe(`${SITE_URL_OFFICIAL}/chat/share/a%2Fb`);
    });
});

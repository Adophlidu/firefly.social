import { SITE_URL_OFFICIAL } from '@dimensiondev/constants/static';
import { describe, expect, it } from 'vitest';

import { buildManageSharesUrl, buildPublicShareUrl } from '#/lib/shareUrl.js';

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

describe('buildManageSharesUrl', () => {
    it('opens Privacy › Shared chats on the given origin and returns to the session', () => {
        expect(buildManageSharesUrl('sess_1', 'https://example.com')).toBe(
            'https://example.com/chat/settings?section=shared&from=sess_1',
        );
    });

    it('falls back to the official origin and encodes the session id', () => {
        expect(buildManageSharesUrl('a/b')).toBe(`${SITE_URL_OFFICIAL}/chat/settings?section=shared&from=a%2Fb`);
    });
});

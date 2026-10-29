import { describe, expect, it } from 'vitest';

import { SITE_URL } from '@dimensiondev/envs/web';

import { getEveProxyHeaders } from '#/helpers/eveProxy.js';

describe('getEveProxyHeaders', () => {
    it('forwards the authorization header with the site Origin', () => {
        const request = new Request('https://firefly.social/api/chat/sessions', {
            headers: { Authorization: 'Bearer token' },
        });
        expect(getEveProxyHeaders(request)).toEqual({
            Origin: new URL(SITE_URL).origin,
            Authorization: 'Bearer token',
        });
    });

    it('sends the site Origin even without authorization', () => {
        const request = new Request('https://staging.firefly.social/api/chat/sessions');
        expect(getEveProxyHeaders(request)).toEqual({ Origin: new URL(SITE_URL).origin });
    });
});

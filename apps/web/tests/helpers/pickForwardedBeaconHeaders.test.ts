import { describe, expect, test } from 'vitest';

import { pickForwardedBeaconHeaders } from '#/helpers/pickForwardedBeaconHeaders.js';

describe('pickForwardedBeaconHeaders', () => {
    test('forwards only the allow-listed headers', () => {
        const headers = pickForwardedBeaconHeaders(
            new Headers({
                'content-type': 'application/json',
                'user-agent': 'Mozilla/5.0',
                'accept-language': 'en-US',
                cookie: 'twitterToken=secret; next-auth.session-token=jwe',
                authorization: 'Bearer token',
                'x-forwarded-for': '203.0.113.1',
                host: 'firefly.social',
            }),
        );

        expect(Object.fromEntries(headers)).toEqual({
            'content-type': 'application/json',
            'user-agent': 'Mozilla/5.0',
            'accept-language': 'en-US',
        });
    });

    test('defaults the content type to JSON', () => {
        const headers = pickForwardedBeaconHeaders(new Headers({ cookie: 'a=b' }));

        expect(Object.fromEntries(headers)).toEqual({ 'content-type': 'application/json' });
    });
});

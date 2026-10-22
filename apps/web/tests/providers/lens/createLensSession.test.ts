import { describe, expect, it } from 'vitest';

import { LensSession } from '#/providers/lens/Session.js';
import { createLensSession } from '#/providers/lens/createLensSession.js';

function encodeToken(payload: Record<string, unknown>) {
    const encoded = btoa(JSON.stringify(payload)).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
    return `header.${encoded}.signature`;
}

describe('createLensSession', () => {
    it('copies session credentials and resolves the actor address from manager claims', () => {
        const idToken = encodeToken({
            sub: '0x2222222222222222222222222222222222222222',
            act: { sub: '0x1111111111111111111111111111111111111111' },
            'tag:lens.dev,2024:role': 'ACCOUNT_MANAGER',
        });
        const session = new LensSession(
            '0xoriginal',
            'access-token',
            1,
            2,
            'refresh-token',
            '0x1111111111111111111111111111111111111111',
            idToken,
        );

        expect(createLensSession('0xaccount', session)).toMatchObject({
            profileId: '0xaccount',
            token: 'access-token',
            refreshToken: 'refresh-token',
            address: '0x1111111111111111111111111111111111111111',
            identityToken: idToken,
        });
    });
});

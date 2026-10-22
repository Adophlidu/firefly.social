import { afterEach, describe, expect, it, vi } from 'vitest';

import { LensSession } from '#/providers/lens/Session.js';
import {
    authenticateLens,
    getLensAuthenticatedAddress,
    getLensAuthenticatedSigner,
    getLensAuthenticationId,
    revokeLensAuthentication,
} from '#/providers/lens/lensAuthenticationApi.js';

const mocks = vi.hoisted(() => ({
    queryLensGraphQL: vi.fn(),
}));

vi.mock('#/providers/lens/lensGraphQL.js', () => ({
    queryLensGraphQL: mocks.queryLensGraphQL,
}));

function encodeToken(payload: Record<string, unknown>) {
    const encoded = btoa(JSON.stringify(payload)).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
    return `header.${encoded}.signature`;
}

afterEach(() => {
    vi.clearAllMocks();
});

describe('lensAuthenticationApi', () => {
    it('authenticates a Lens profile through public challenge and authenticate mutations', async () => {
        const idToken = encodeToken({
            sid: 'authentication-id',
            sub: '0x2222222222222222222222222222222222222222',
            act: { sub: '0x1111111111111111111111111111111111111111' },
            'tag:lens.dev,2024:role': 'ACCOUNT_OWNER',
        });
        mocks.queryLensGraphQL
            .mockResolvedValueOnce({ value: { id: 'challenge-id', text: 'Sign this challenge' } })
            .mockResolvedValueOnce({
                value: { __typename: 'AuthenticationTokens', accessToken: 'access', refreshToken: 'refresh', idToken },
            });

        await expect(
            authenticateLens({ accountOwner: { owner: '0xowner', account: '0xaccount' } }, async () => '0xsignature'),
        ).resolves.toEqual({ accessToken: 'access', refreshToken: 'refresh', idToken });

        expect(mocks.queryLensGraphQL).toHaveBeenNthCalledWith(
            1,
            'FireflyLensChallenge',
            expect.stringContaining('challenge(request: $request)'),
            { request: { accountOwner: { owner: '0xowner', account: '0xaccount' } } },
            undefined,
            { withSession: false },
        );
        expect(mocks.queryLensGraphQL).toHaveBeenNthCalledWith(
            2,
            'FireflyLensAuthenticate',
            expect.stringContaining('authenticate(request: $request)'),
            { request: { id: 'challenge-id', signature: '0xsignature' } },
            undefined,
            { withSession: false },
        );
        expect(getLensAuthenticatedAddress(idToken)).toBe('0x1111111111111111111111111111111111111111');
        expect(getLensAuthenticatedSigner(idToken)).toBe('0x2222222222222222222222222222222222222222');
        expect(getLensAuthenticationId(idToken)).toBe('authentication-id');
    });

    it('revokes the authentication id with the removed session access token', async () => {
        const idToken = encodeToken({ sid: 'authentication-id' });
        const session = new LensSession('0xaccount', 'access-token', 0, 1, 'refresh-token', '0xaddress', idToken);

        await revokeLensAuthentication(session);

        expect(mocks.queryLensGraphQL).toHaveBeenCalledWith(
            'FireflyLensRevokeAuthentication',
            expect.stringContaining('revokeAuthentication(request: $request)'),
            { request: { authenticationId: 'authentication-id' } },
            undefined,
            { accessToken: 'access-token' },
        );
    });

    it('rejects an unsupported authenticated role', () => {
        const idToken = encodeToken({
            sub: '0x2222222222222222222222222222222222222222',
            'tag:lens.dev,2024:role': 'UNKNOWN_ROLE',
        });

        expect(() => getLensAuthenticatedAddress(idToken)).toThrow('Unexpected Lens authenticated role');
    });
});

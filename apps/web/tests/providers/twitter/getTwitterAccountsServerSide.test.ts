import { HIDDEN_SECRET } from '@dimensiondev/constants/static';
import { SourceInURL } from '@dimensiondev/enums';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { getTwitterAccountsServerSide } from '#/providers/twitter/getTwitterAccountsServerSide.js';
import type { SocialAccountTwitter } from '#/types/sync.js';

const mocks = vi.hoisted(() => ({
    hget: vi.fn(),
    verify: vi.fn(),
}));

vi.mock('#/libs/Redis.js', () => ({
    redisReader: { hget: mocks.hget },
}));

vi.mock('#/providers/twitter/verifySessionPayload.js', () => ({
    verifyTwitterSessionPayload: mocks.verify,
}));

function account(overrides: Partial<SocialAccountTwitter> = {}): SocialAccountTwitter {
    return {
        type: SourceInURL.X,
        user_id: '1001',
        handle: 'alice',
        consumerKey: 'ck-alice',
        consumerKeySecret: HIDDEN_SECRET,
        accessToken: '1001-token',
        accessTokenSecret: 'token-secret',
        ...overrides,
    };
}

describe('getTwitterAccountsServerSide', () => {
    beforeEach(() => {
        mocks.hget.mockReset();
        mocks.verify.mockReset();
    });

    it('keeps an account that already carries its own secret without touching storage', async () => {
        const own = account({ consumerKeySecret: 'my-own-secret' });

        await expect(getTwitterAccountsServerSide([own])).resolves.toEqual([own]);
        expect(mocks.hget).not.toHaveBeenCalled();
        expect(mocks.verify).not.toHaveBeenCalled();
    });

    it('fills in the stored secret only after X confirms the token pair belongs to that app', async () => {
        mocks.hget.mockResolvedValue('stored-secret');
        mocks.verify.mockResolvedValue(true);

        const result = await getTwitterAccountsServerSide([account()]);

        expect(result).toEqual([account({ consumerKeySecret: 'stored-secret' })]);
        expect(mocks.verify).toHaveBeenCalledWith({
            clientId: '1001',
            consumerKey: 'ck-alice',
            consumerSecret: 'stored-secret',
            accessToken: '1001-token',
            accessTokenSecret: 'token-secret',
        });
    });

    it('drops an account whose token pair X rejects, so a bare consumer key reveals nothing', async () => {
        mocks.hget.mockResolvedValue('victim-secret');
        mocks.verify.mockResolvedValue(false);

        await expect(getTwitterAccountsServerSide([account({ consumerKey: 'ck-victim' })])).resolves.toEqual([]);
    });

    it('drops an account when no secret is stored and never calls X for it', async () => {
        mocks.hget.mockResolvedValue(null);

        await expect(getTwitterAccountsServerSide([account()])).resolves.toEqual([]);
        expect(mocks.verify).not.toHaveBeenCalled();
    });

    it('drops an account whose verification fails instead of guessing', async () => {
        mocks.hget.mockResolvedValue('stored-secret');
        mocks.verify.mockRejectedValue(new Error('X is down'));

        await expect(getTwitterAccountsServerSide([account()])).resolves.toEqual([]);
    });

    it('handles each account on its own', async () => {
        mocks.hget.mockImplementation(async (_key: string, field: string) =>
            field === 'ck-alice' ? 'alice-secret' : 'victim-secret',
        );
        mocks.verify.mockImplementation(async (payload: { consumerKey: string }) => payload.consumerKey === 'ck-alice');

        const result = await getTwitterAccountsServerSide([
            account(),
            account({ user_id: '2002', handle: 'mallory', consumerKey: 'ck-victim', accessToken: '2002-token' }),
        ]);

        expect(result).toEqual([account({ consumerKeySecret: 'alice-secret' })]);
    });
});

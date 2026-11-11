import { HIDDEN_SECRET } from '@dimensiondev/constants/static';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { type SessionPayload, TwitterSessionPayload } from '#/providers/twitter/SessionPayload.js';

const mocks = vi.hoisted(() => ({ hget: vi.fn(), hsetnx: vi.fn(), hexpire: vi.fn(), verify: vi.fn() }));

vi.mock('@dimensiondev/envs/web', () => ({
    envs: { internal: { TWITTER_CLIENT_ID: 'ck-firefly', TWITTER_CLIENT_SECRET: 'cs-firefly' }, external: {} },
}));

vi.mock('#/libs/Redis.js', () => ({
    redisReader: { hget: mocks.hget },
    redisWriter: { hsetnx: mocks.hsetnx, hexpire: mocks.hexpire },
}));

vi.mock('#/providers/twitter/verifySessionPayload.js', () => ({
    verifyTwitterSessionPayload: mocks.verify,
}));

function payload(overrides: Partial<SessionPayload> = {}): SessionPayload {
    return {
        clientId: '1001',
        consumerKey: 'ck-firefly',
        consumerSecret: HIDDEN_SECRET,
        accessToken: '1001-token',
        accessTokenSecret: 'token-secret',
        ...overrides,
    };
}

describe('TwitterSessionPayload.recordPayload', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('accepts the hidden marker for the internal app without storing anything', async () => {
        await expect(TwitterSessionPayload.recordPayload(payload())).resolves.toEqual(payload());
        expect(mocks.hsetnx).not.toHaveBeenCalled();
    });

    it('still rejects the hidden marker for a custom app', async () => {
        await expect(TwitterSessionPayload.recordPayload(payload({ consumerKey: 'ck-custom' }))).rejects.toThrow(
            'Cannot record hidden secret',
        );
    });

    it('stores a custom app secret only after X accepts it', async () => {
        mocks.verify.mockResolvedValue(true);

        await TwitterSessionPayload.recordPayload(payload({ consumerKey: 'ck-custom', consumerSecret: 'cs-custom' }));

        expect(mocks.hsetnx).toHaveBeenCalledWith(expect.anything(), 'ck-custom', 'cs-custom');
    });
});

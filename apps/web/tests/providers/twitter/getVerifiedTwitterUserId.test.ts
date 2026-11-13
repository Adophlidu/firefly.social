import { ApiResponseError } from 'twitter-api-v2';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const me = vi.fn();

vi.mock('twitter-api-v2', async (importOriginal) => {
    const actual = await importOriginal<typeof import('twitter-api-v2')>();
    return {
        ...actual,
        TwitterApi: vi.fn().mockImplementation(function () {
            return { v2: { me } };
        }),
    };
});

vi.mock('#/helpers/memoizeWithRedis.js', () => ({
    memoizeWithRedis: (fn: unknown) => fn,
}));

const { getVerifiedTwitterUserId } = await import('#/providers/twitter/getVerifiedTwitterUserId.js');

const credentials = {
    consumerKey: 'key',
    consumerSecret: 'secret',
    // The prefix claims another user's id; only X's answer counts.
    accessToken: '111-forged',
    accessTokenSecret: 'token-secret',
};

describe('getVerifiedTwitterUserId', () => {
    beforeEach(() => {
        me.mockReset();
    });

    it('returns the id X reports, not the access token prefix', async () => {
        me.mockResolvedValue({ data: { id: '222' } });
        await expect(getVerifiedTwitterUserId(credentials)).resolves.toBe('222');
    });

    it('returns null when X rejects the credentials', async () => {
        me.mockRejectedValue(
            new ApiResponseError('Unauthorized', {
                code: 401,
                request: {} as never,
                response: { statusCode: 401, headers: {} } as never,
                headers: {},
                data: {} as never,
            }),
        );
        await expect(getVerifiedTwitterUserId(credentials)).resolves.toBeNull();
    });

    it('propagates transient failures', async () => {
        me.mockRejectedValue(new Error('network down'));
        await expect(getVerifiedTwitterUserId(credentials)).rejects.toThrow('network down');
    });
});

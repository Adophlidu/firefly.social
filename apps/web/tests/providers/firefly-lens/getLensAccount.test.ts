import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ fetch: vi.fn() }));
vi.mock('#/providers/firefly/SessionHolder.js', () => ({ fireflySessionHolder: { fetch: mocks.fetch } }));
vi.mock('#/settings/index.js', () => ({ settings: { FIREFLY_ROOT_URL: 'https://api-dev.firefly.land' } }));

import { getLensAccount } from '#/providers/firefly/lens-account/getLensAccount.js';

beforeEach(() => vi.resetAllMocks());

describe('getLensAccount', () => {
    it('unwraps the account array from the { code, data } envelope', async () => {
        const record = { status: 'success', lens_account: '0xaccount', lens_access_token: 'token' };
        mocks.fetch.mockResolvedValue({ code: 0, data: [record] });
        await expect(getLensAccount()).resolves.toEqual([record]);
        expect(mocks.fetch).toHaveBeenCalledWith('https://api-dev.firefly.land/v2/lens_account/account');
    });

    it('preserves an empty account list', async () => {
        mocks.fetch.mockResolvedValue({ code: 0, data: [] });
        await expect(getLensAccount()).resolves.toEqual([]);
    });

    it('throws the backend error when the envelope carries one', async () => {
        mocks.fetch.mockResolvedValue({ code: 401, error: 'Expired Auth' });
        await expect(getLensAccount()).rejects.toThrow('Expired Auth');
    });
});

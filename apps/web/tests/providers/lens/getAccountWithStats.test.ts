import { NotFoundError } from '@dimensiondev/utils/error';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
    fetchLensAccount: vi.fn(),
    fetchLensAccountWithStats: vi.fn(),
}));

vi.mock('#/providers/lens/lensProfileApi.js', () => ({
    fetchLensAccount: mocks.fetchLensAccount,
    fetchLensAccountWithStats: mocks.fetchLensAccountWithStats,
}));

import { getAccountWithStatsByHandle } from '#/providers/lens/getAccountWithStats.js';

describe('getAccountWithStatsByHandle', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('passes the namespace to both requests', async () => {
        mocks.fetchLensAccountWithStats.mockResolvedValue({ account: null, accountStats: null });

        await expect(getAccountWithStatsByHandle('foo', '0x472E74CC4b59D48Dc2798f390D4aB8e15F4fccCa')).rejects.toThrow(
            NotFoundError,
        );
        expect(mocks.fetchLensAccountWithStats).toHaveBeenCalledWith(
            { username: { localName: 'foo', namespace: '0x472E74CC4b59D48Dc2798f390D4aB8e15F4fccCa' } },
            { username: { localName: 'foo', namespace: '0x472E74CC4b59D48Dc2798f390D4aB8e15F4fccCa' } },
        );
    });

    it('turns the accountStats error for a missing account into NotFoundError', async () => {
        mocks.fetchLensAccountWithStats.mockRejectedValue(new Error('No account or valid username provided'));
        mocks.fetchLensAccount.mockResolvedValue(null);

        await expect(getAccountWithStatsByHandle('missing')).rejects.toThrow(NotFoundError);
    });

    it('keeps the original error when the account exists or the fallback lookup fails', async () => {
        const error = new Error('upstream down');
        mocks.fetchLensAccountWithStats.mockRejectedValue(error);

        mocks.fetchLensAccount.mockResolvedValue({ address: '0x1' });
        await expect(getAccountWithStatsByHandle('foo')).rejects.toBe(error);

        mocks.fetchLensAccount.mockRejectedValue(new Error('still down'));
        await expect(getAccountWithStatsByHandle('foo')).rejects.toBe(error);
    });
});

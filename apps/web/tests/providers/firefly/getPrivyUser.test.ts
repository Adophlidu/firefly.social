import { FireflyApiError } from '@dimensiondev/utils/error';
import { afterEach, describe, expect, test, vi } from 'vitest';

const fetchWithSession = vi.hoisted(() => vi.fn());

vi.mock('#/providers/firefly/SessionHolder.js', () => ({ fireflySessionHolder: { fetchWithSession } }));
vi.mock('#/settings/index.js', () => ({ settings: { FIREFLY_ROOT_URL: 'https://api.test' } }));

import { FetchError } from '#/constants/error.js';
import { getPrivyUser } from '#/providers/firefly/endpoint/getPrivyUser.js';

const NO_PRIVY_USER = JSON.stringify({ code: 2614, error: ['Requested wallet is not connected to the account'] });

afterEach(() => {
    vi.clearAllMocks();
});

describe('getPrivyUser', () => {
    test('returns the Privy user', async () => {
        const user = { linked_accounts: [] };
        fetchWithSession.mockResolvedValue({ code: 0, data: user });

        await expect(getPrivyUser()).resolves.toBe(user);
        expect(fetchWithSession).toHaveBeenCalledWith('https://api.test/v1/privy-api/user', { signal: undefined });
    });

    test('is null while the account has no Privy user (HTTP 400)', async () => {
        fetchWithSession.mockRejectedValue(new FetchError('400', 'u', 400, 'Bad Request', NO_PRIVY_USER));

        await expect(getPrivyUser()).resolves.toBeNull();
    });

    test('is null while the account has no Privy user (error envelope)', async () => {
        fetchWithSession.mockResolvedValue({ code: 2614, error: ['Requested wallet is not connected to the account'] });

        await expect(getPrivyUser()).resolves.toBeNull();
    });

    test('rethrows any other failure', async () => {
        const failure = new FetchError('500', 'u', 500, 'Internal Server Error', '{"code":1000}');
        fetchWithSession.mockRejectedValue(failure);
        await expect(getPrivyUser()).rejects.toBe(failure);

        fetchWithSession.mockResolvedValue({ code: 2001, error: 'other' });
        await expect(getPrivyUser()).rejects.toBeInstanceOf(FireflyApiError);
    });
});

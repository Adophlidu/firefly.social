import { beforeEach, describe, expect, test, vi } from 'vitest';

import { getHiddenTokens } from '#/providers/firefly/endpoint/tokenUserVisibility.js';

const { fetchMock } = vi.hoisted(() => ({ fetchMock: vi.fn() }));

vi.mock('#/providers/firefly/SessionHolder.js', () => ({
    fireflySessionHolder: {
        fetch: fetchMock,
        withSession: (fn: (session: object) => unknown) => fn({}),
    },
}));
vi.mock('#/settings/index.js', () => ({
    settings: { FIREFLY_ROOT_URL: 'https://api.example' },
}));
vi.mock('@dimensiondev/exception-tracker', async (importOriginal) => ({
    ...(await importOriginal<typeof import('@dimensiondev/exception-tracker')>()),
    captureException: vi.fn(),
}));

beforeEach(() => {
    fetchMock.mockReset();
});

describe('getHiddenTokens', () => {
    test('follows the cursor and concatenates pages', async () => {
        fetchMock
            .mockResolvedValueOnce({ code: 0, data: { list: [{ chain_id: 1, address: '0xa' }], cursor: '2' } })
            .mockResolvedValueOnce({ code: 0, data: { list: [{ chain_id: 1, address: '0xb' }], cursor: null } });

        await expect(getHiddenTokens()).resolves.toEqual([
            { chain_id: 1, address: '0xa' },
            { chain_id: 1, address: '0xb' },
        ]);
    });

    // React Query rejects a queryFn that resolves to undefined ("data is undefined").
    test('resolves to an empty list when the request fails', async () => {
        fetchMock.mockRejectedValue(new TypeError('Failed to fetch'));

        await expect(getHiddenTokens()).resolves.toEqual([]);
    });
});

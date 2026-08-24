import { beforeEach, describe, expect, test, vi } from 'vitest';

import { getSwapActivityByHash } from '#/providers/firefly/endpoint/getSwapActivityByHash.js';

const { fetchMock } = vi.hoisted(() => ({ fetchMock: vi.fn() }));

vi.mock('#/providers/firefly/SessionHolder.js', () => ({
    fireflySessionHolder: { fetch: fetchMock },
}));
vi.mock('#/settings/index.js', () => ({
    settings: { FIREFLY_ROOT_URL: 'https://api.example' },
}));

beforeEach(() => {
    fetchMock.mockReset();
    fetchMock.mockResolvedValue({ code: 0, data: [{ hash: 'order-uid' }] });
});

describe('getSwapActivityByHash', () => {
    test('queries an intent order in realtime with an integer chain id', async () => {
        await getSwapActivityByHash('order-uid', 42161, { isIntent: true, waitForToken: false });

        const init = fetchMock.mock.calls[0]?.[1] as RequestInit;
        expect(JSON.parse(init.body as string)).toEqual({
            list: [{ hash: 'order-uid', chain_id: 42161 }],
            is_realtime: true,
            is_intent: true,
        });
    });

    test('keeps the established regular swap payload free of intent fields', async () => {
        await getSwapActivityByHash('0xhash', 1, { waitForToken: false });

        const init = fetchMock.mock.calls[0]?.[1] as RequestInit;
        expect(JSON.parse(init.body as string)).toEqual({
            list: [{ hash: '0xhash', chain_id: 1 }],
            is_realtime: false,
        });
    });
});

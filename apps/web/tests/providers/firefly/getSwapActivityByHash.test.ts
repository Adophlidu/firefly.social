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

    test('bounds each attempt with an abort signal', async () => {
        await getSwapActivityByHash('0xhash', 1, { waitForToken: false });

        const init = fetchMock.mock.calls[0]?.[1] as RequestInit;
        expect(init.signal).toBeInstanceOf(AbortSignal);
    });

    test('falls back to the realtime read when the indexed read times out', async () => {
        fetchMock.mockRejectedValueOnce(new DOMException('The operation timed out.', 'TimeoutError'));

        const result = await getSwapActivityByHash('0xhash', 1, { waitForToken: false });

        expect(fetchMock).toHaveBeenCalledTimes(2);
        const fallbackInit = fetchMock.mock.calls[1]?.[1] as RequestInit;
        expect(JSON.parse(fallbackInit.body as string).is_realtime).toBe(true);
        expect(result).toEqual({ hash: 'order-uid' });
    });

    test('surfaces non-timeout failures of the indexed read', async () => {
        fetchMock.mockRejectedValueOnce(new Error('NetworkError'));

        await expect(getSwapActivityByHash('0xhash', 1, { waitForToken: false })).rejects.toThrow('NetworkError');
        expect(fetchMock).toHaveBeenCalledTimes(1);
    });
});

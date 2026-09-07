// @vitest-environment jsdom

import { afterEach, describe, expect, test, vi } from 'vitest';

import { forceTwitterSignOut } from '#/providers/twitter/forceSignOut.js';

afterEach(() => {
    vi.unstubAllGlobals();
});

describe('forceTwitterSignOut', () => {
    test('POSTs to the bounded no-upstream route with an abort timeout', async () => {
        const fetchMock = vi.fn().mockResolvedValue(new Response(null));
        vi.stubGlobal('fetch', fetchMock);

        await forceTwitterSignOut();

        expect(fetchMock).toHaveBeenCalledTimes(1);
        const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
        expect(url).toBe('/api/auth/force-signout');
        expect(init.method).toBe('POST');
        expect(init.signal).toBeInstanceOf(AbortSignal);
    });

    test('never rejects when the request fails', async () => {
        vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('network down')));

        await expect(forceTwitterSignOut()).resolves.toBeUndefined();
    });
});

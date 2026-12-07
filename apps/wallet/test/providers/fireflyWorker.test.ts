import { afterEach, describe, expect, it, vi } from 'vitest';

import { fireflyWorkerEndpoint } from '#/providers/firefly/worker.js';

const ADDRESS = '0x1111111111111111111111111111111111111111';

function stubResponse(body: unknown, status = 200) {
    const fetch = vi.fn(async (_input: RequestInfo | URL) => Response.json(body, { status }));
    vi.stubGlobal('fetch', fetch);
    return fetch;
}

afterEach(() => {
    vi.unstubAllGlobals();
});

describe('fireflyWorkerEndpoint.lookupRealtime', () => {
    it('asks the realtime route, not the indexed one', async () => {
        const fetch = stubResponse({ success: true, data: { address: ADDRESS, domain: 'alice.eth' } });

        await expect(fireflyWorkerEndpoint.lookupRealtime('alice.eth')).resolves.toBe(ADDRESS);
        expect(new URL(String(fetch.mock.calls[0]?.[0])).pathname).toBe('/ens/lookup/realtime');
    });

    it('returns null for a name without an address', async () => {
        stubResponse({ success: true, data: { address: null, domain: 'alice.eth' } });

        await expect(fireflyWorkerEndpoint.lookupRealtime('alice.eth')).resolves.toBeNull();
    });

    it('returns null for a name the worker rejects as invalid', async () => {
        stubResponse({ success: false, error: { code: 40001, message: 'Invalid domain' } }, 400);

        await expect(fireflyWorkerEndpoint.lookupRealtime('a..eth')).resolves.toBeNull();
    });

    it('throws when the chain could not be read', async () => {
        stubResponse({ success: false, error: { code: 40001, message: 'Failed' } }, 502);

        await expect(fireflyWorkerEndpoint.lookupRealtime('alice.eth')).rejects.toThrow();
    });
});

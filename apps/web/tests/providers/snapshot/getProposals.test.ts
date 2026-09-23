import { beforeEach, describe, expect, test, vi } from 'vitest';

const { get } = vi.hoisted(() => ({ get: vi.fn() }));

vi.mock('@dimensiondev/workers-client', () => ({
    snapshotWorker: { snapshot: { proposals: { $get: get } } },
}));
vi.mock('@dimensiondev/utils/resolveResponseData', () => ({ resolveResponseData: () => [] }));

import { getProposals } from '#/providers/snapshot/getProposals.js';

describe('getProposals', () => {
    beforeEach(() => {
        get.mockReset();
        get.mockResolvedValue({ json: vi.fn().mockResolvedValue({}) });
    });

    test('forwards the abort signal to the Snapshot worker request', async () => {
        const signal = new AbortController().signal;

        await getProposals(['proposal'], signal);

        expect(get).toHaveBeenCalledWith({ query: { ids: 'proposal' } }, { init: { signal } });
    });
});

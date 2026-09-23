import { createIndicator } from '@dimensiondev/utils/pageable';
import { beforeEach, describe, expect, test, vi } from 'vitest';

const { fetch, getProposals, urlcat } = vi.hoisted(() => ({
    fetch: vi.fn(),
    getProposals: vi.fn(),
    urlcat: vi.fn(() => 'https://example.com/discover/snapshots'),
}));

vi.mock('urlcat', () => ({ default: urlcat }));
vi.mock('#/helpers/formatSnapshotFromFirefly.js', () => ({
    formatSnapshotActivityFromFirefly: () => ({ id: 'activity' }),
}));
vi.mock('@dimensiondev/utils/resolveFireflyResponseData', () => ({
    resolveFireflyResponseData: () => ({
        cursor: null,
        result: [{ metadata: { proposal_id: 'proposal' } }],
    }),
}));
vi.mock('#/providers/firefly/SessionHolder.js', () => ({ fireflySessionHolder: { fetch } }));
vi.mock('#/providers/snapshot/getProposals.js', () => ({ getProposals }));
vi.mock('#/settings/index.js', () => ({ settings: { FIREFLY_ROOT_URL: 'https://example.com' } }));

import { discoverSnapshotActivity } from '#/providers/firefly/endpoint/discoverSnapshotActivity.js';

describe('discoverSnapshotActivity', () => {
    beforeEach(() => {
        fetch.mockReset();
        fetch.mockResolvedValue({});
        getProposals.mockReset();
        getProposals.mockResolvedValue([{ id: 'proposal' }]);
        urlcat.mockClear();
    });

    test('forwards the requested page size and abort signal to both requests', async () => {
        const signal = new AbortController().signal;
        const indicator = createIndicator(undefined, 'cursor', 5);

        await discoverSnapshotActivity(indicator, signal, { withSession: false });

        expect(urlcat).toHaveBeenCalledWith(
            'https://example.com',
            '/v2/discover/snapshot/timeline',
            expect.objectContaining({ cursor: 'cursor', size: 5 }),
        );
        expect(fetch).toHaveBeenCalledWith(
            'https://example.com/discover/snapshots',
            { signal },
            { withSession: false },
        );
        expect(getProposals).toHaveBeenCalledWith(['proposal'], signal);
    });

    test('keeps the base activity when proposal enrichment fails', async () => {
        getProposals.mockRejectedValue(new Error('Snapshot unavailable'));

        const result = await discoverSnapshotActivity();

        expect(result.data).toEqual([{ id: 'activity', proposal: undefined }]);
    });

    test('does not swallow proposal cancellation', async () => {
        const controller = new AbortController();
        const error = new DOMException('Cancelled', 'AbortError');
        getProposals.mockImplementation(async () => {
            controller.abort(error);
            throw error;
        });

        await expect(discoverSnapshotActivity(undefined, controller.signal)).rejects.toBe(error);
    });
});

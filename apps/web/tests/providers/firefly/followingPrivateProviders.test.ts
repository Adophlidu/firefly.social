import { PredictionPlatform } from '@dimensiondev/enums';
import { createIndicator } from '@dimensiondev/utils/pageable';
import { beforeEach, describe, expect, test, vi } from 'vitest';

const { fetchWithSession, getProposals } = vi.hoisted(() => ({
    fetchWithSession: vi.fn(),
    getProposals: vi.fn(async () => []),
}));

vi.mock('#/helpers/formatArticleFromFirefly.js', () => ({ formatArticleFromFirefly: vi.fn((value) => value) }));
vi.mock('#/helpers/formatSnapshotFromFirefly.js', () => ({
    formatSnapshotActivityFromFirefly: vi.fn((value) => value),
}));
vi.mock('#/helpers/formatPolymarketFromFirefly.js', () => ({ formatPolymarketFromFirefly: vi.fn((value) => value) }));
vi.mock('@dimensiondev/utils/resolveFireflyResponseData', () => ({
    resolveFireflyResponseData: vi.fn((value) => value),
}));
vi.mock('#/providers/firefly/SessionHolder.js', () => ({ fireflySessionHolder: { fetchWithSession } }));
vi.mock('#/providers/snapshot/getProposals.js', () => ({ getProposals }));
vi.mock('#/settings/index.js', () => ({ settings: { FIREFLY_ROOT_URL: 'https://api.firefly.land' } }));

import { getFollowingSnapshotActivity } from '#/providers/firefly/endpoint/getFollowingSnapshotActivity.js';
import { getFollowingArticlesFeed } from '#/providers/firefly/feed/getFollowingArticlesFeed.js';
import { getFollowingBetsFeed } from '#/providers/firefly/feed/getFollowingBetsFeed.js';
import { getFollowingPerpsFeed } from '#/providers/firefly/feed/getFollowingPerpsFeed.js';
import { getFollowingSwapsFeed } from '#/providers/firefly/feed/getFollowingSwapsFeed.js';

describe('private Following providers', () => {
    beforeEach(() => {
        fetchWithSession.mockReset();
        fetchWithSession.mockResolvedValue({ cursor: undefined, result: [] });
        getProposals.mockClear();
    });

    test.each([
        ['articles', (signal: AbortSignal) => getFollowingArticlesFeed(createIndicator(), undefined, signal)],
        ['snapshot', (signal: AbortSignal) => getFollowingSnapshotActivity({ indicator: createIndicator(), signal })],
        ['swaps', (signal: AbortSignal) => getFollowingSwapsFeed([], undefined, createIndicator(), 30, signal)],
        ['perps', (signal: AbortSignal) => getFollowingPerpsFeed(undefined, createIndicator(), 30, signal)],
        [
            'prediction',
            (signal: AbortSignal) =>
                getFollowingBetsFeed({
                    indicator: createIndicator(),
                    platforms: [PredictionPlatform.Polymarket],
                    signal,
                }),
        ],
    ] as const)('%s requires a session and forwards cancellation', async (name, request) => {
        const signal = new AbortController().signal;

        await request(signal);

        expect(fetchWithSession).toHaveBeenCalledTimes(1);
        expect(fetchWithSession).toHaveBeenCalledWith(expect.any(String), expect.objectContaining({ signal }));
        if (name === 'snapshot') expect(getProposals).toHaveBeenCalledWith([], signal);
    });
});

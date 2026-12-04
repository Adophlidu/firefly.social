import { Source } from '@dimensiondev/enums';
import { createIndicator, createNextIndicator, createPageable, type PageIndicator } from '@dimensiondev/utils/pageable';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { Profile } from '#/providers/types/SocialMedia.js';

const getSuggestedFollowsMock = vi.hoisted(() => vi.fn());

vi.mock('#/configs/queryClient.js', () => ({
    queryClient: {
        ensureQueryData: ({ queryFn }: { queryFn: () => unknown }) => queryFn(),
    },
}));

vi.mock('#/helpers/getSessionFromStorage.js', () => ({
    getSessionFromStorageBySource: () => null,
}));

vi.mock('#/helpers/resolveSocialMediaProvider.js', () => ({
    resolveSocialMediaProvider: () => ({ getSuggestedFollows: getSuggestedFollowsMock }),
}));

import { getSuggestedFollowsInCard, getSuggestedFollowsInPage } from '#/services/getSuggestedFollows.js';

function makeProfiles(prefix: string, count: number, following: boolean) {
    return Array.from(
        { length: count },
        (_, i) => ({ profileId: `${prefix}-${i}`, viewerContext: { following } }) as unknown as Profile,
    );
}

// Each call returns the next page in `pages`; every page except the last advertises a next cursor.
function servePages(pages: Profile[][]) {
    getSuggestedFollowsMock.mockImplementation(
        async (_includeFollowingStatus?: boolean, _locale?: unknown, indicator?: PageIndicator) => {
            const pageNo = indicator?.id ? Number.parseInt(indicator.id, 10) : 1;
            const data = pages[pageNo - 1] ?? [];
            const next = pageNo < pages.length ? createNextIndicator(indicator, `${pageNo + 1}`) : undefined;
            return createPageable(data, createIndicator(indicator), next);
        },
    );
}

describe('getSuggestedFollows', () => {
    beforeEach(() => {
        getSuggestedFollowsMock.mockReset();
    });

    it('card keeps paging past a page the viewer already follows entirely', async () => {
        servePages([makeProfiles('followed', 20, true), makeProfiles('fresh', 20, false)]);

        const result = await getSuggestedFollowsInCard(Source.Farcaster);

        expect(getSuggestedFollowsMock).toHaveBeenCalledTimes(2);
        expect(result.map((x) => x.profileId)).toEqual(makeProfiles('fresh', 20, false).map((x) => x.profileId));
    });

    it('page keeps paging past a page the viewer already follows entirely', async () => {
        servePages([
            makeProfiles('followed', 20, true),
            makeProfiles('fresh', 20, false),
            makeProfiles('more', 20, false),
        ]);

        const result = await getSuggestedFollowsInPage(Source.Farcaster);

        expect(getSuggestedFollowsMock).toHaveBeenCalledTimes(2);
        expect(result.data).toHaveLength(20);
        expect(result.data.every((x) => x.profileId.startsWith('fresh-'))).toBe(true);
        expect(result.nextIndicator?.id).toBe('3');
    });

    it('card stops at an empty provider page even when it advertises a next cursor', async () => {
        servePages(Array.from({ length: 12 }, () => []));

        const result = await getSuggestedFollowsInCard(Source.Twitter);

        expect(getSuggestedFollowsMock).toHaveBeenCalledTimes(1);
        expect(result).toEqual([]);
    });

    it('page drops the cursor at an empty provider page so infinite lists stop', async () => {
        servePages(Array.from({ length: 12 }, () => []));

        const result = await getSuggestedFollowsInPage(Source.Twitter);

        expect(getSuggestedFollowsMock).toHaveBeenCalledTimes(1);
        expect(result.data).toEqual([]);
        expect(result.nextIndicator).toBeUndefined();
    });
});

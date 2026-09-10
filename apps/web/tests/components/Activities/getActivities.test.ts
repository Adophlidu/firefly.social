import { ActivitiesPlatform, ArticlePlatform, Source } from '@dimensiondev/enums';
import { createIndicator, createPageable } from '@dimensiondev/utils/pageable';
import { beforeEach, describe, expect, test, vi } from 'vitest';

const { discoverArticles, discoverSnapshotActivity } = vi.hoisted(() => ({
    discoverArticles: vi.fn(),
    discoverSnapshotActivity: vi.fn(),
}));

vi.mock('#/providers/firefly/article/discoverArticlesByAddress.js', () => ({ discoverArticlesByAddress: vi.fn() }));
vi.mock('#/providers/firefly/endpoint/getFollowingSnapshotActivity.js', () => ({
    getFollowingSnapshotActivity: vi.fn(),
}));
vi.mock('#/providers/firefly/feed/getDiscoverArticlesFeed.js', () => ({ getDiscoverArticlesFeed: discoverArticles }));
vi.mock('#/providers/firefly/feed/getDiscoverSnapshotFeed.js', () => ({
    getDiscoverSnapshotFeed: discoverSnapshotActivity,
}));
vi.mock('#/providers/firefly/feed/getFollowingArticlesFeed.js', () => ({ getFollowingArticlesFeed: vi.fn() }));
vi.mock('#/providers/firefly/feed/getFollowingSnapshotFeed.js', () => ({ getFollowingSnapshotFeed: vi.fn() }));

import { getForYouActivities } from '#/components/Activities/getActivities.js';

describe('getForYouActivities', () => {
    beforeEach(() => {
        discoverArticles.mockReset();
        discoverSnapshotActivity.mockReset();
    });

    test.each([
        [Source.Article, discoverArticles],
        [Source.DAOs, discoverSnapshotActivity],
    ] as const)('forwards the PageIndicator and signal for %s', async (source, provider) => {
        const indicator = createIndicator(undefined, '', 5);
        const signal = new AbortController().signal;
        provider.mockResolvedValue(createPageable([], indicator));

        await getForYouActivities(source, undefined, undefined, {
            indicator,
            language: 'en',
            signal,
            withSession: false,
        });

        if (source === Source.Article) {
            expect(provider).toHaveBeenCalledWith(indicator, undefined, signal, {
                language: 'en',
                withSession: false,
            });
        } else {
            expect(provider).toHaveBeenCalledWith(indicator, signal, { withSession: false });
        }
    });

    test('treats Paragraph as Paragraph and Mirror for the discover feed', async () => {
        const indicator = createIndicator(undefined, '', 10);
        discoverArticles.mockResolvedValue(createPageable([], indicator));

        await getForYouActivities(Source.Article, [ActivitiesPlatform.Paragraph], undefined, {
            indicator,
            language: 'en',
            withSession: false,
        });

        expect(discoverArticles).toHaveBeenCalledWith(
            indicator,
            [ArticlePlatform.Paragraph, ArticlePlatform.Mirror],
            undefined,
            { language: 'en', withSession: false },
        );
    });
});

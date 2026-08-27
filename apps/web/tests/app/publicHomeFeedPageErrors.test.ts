import type { ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, test, vi } from 'vitest';

const loaders = vi.hoisted(() => ({
    activities: vi.fn(),
    posts: vi.fn(),
    prediction: vi.fn(),
    worldCup: vi.fn(),
}));

vi.mock('next/cache.js', () => ({ io: vi.fn() }));
vi.mock('@dimensiondev/ui/LoadingIcon', () => ({ LoadingIcon: () => null }));
vi.mock('#/helpers/createSiteMetadata.js', () => ({ createSiteMetadata: () => ({}) }));
vi.mock('#/esm/navigation/server.js', () => ({ unstable_rethrow: vi.fn() }));
vi.mock('#/app/[locale]/(normal)/(home)/(discover)/posts/getDiscoverPostsPageData.js', () => ({
    getDiscoverPostsPageData: loaders.posts,
}));
vi.mock('#/app/[locale]/(normal)/(home)/(discover)/activities/getDiscoverActivitiesPageData.js', () => ({
    getDiscoverActivitiesPageData: loaders.activities,
}));
vi.mock('#/app/[locale]/(normal)/(home)/(discover)/prediction/getDiscoverPredictionPageData.js', () => ({
    getDiscoverPredictionPageData: loaders.prediction,
}));
vi.mock('#/app/[locale]/(normal)/(home)/(discover)/world-cup-feed/getWorldCupFeedPageData.js', () => ({
    getWorldCupFeedPageData: loaders.worldCup,
}));
vi.mock('#/components/Posts/DiscoverPostList.js', () => ({
    DiscoverPostList: () => null,
    DiscoverPostListFallback: () => null,
}));
vi.mock('#/components/Activities/ForYouActivities.js', () => ({
    ForYouActivities: () => null,
    ForYouActivitiesFallback: () => null,
}));
vi.mock('#/components/Prediction/DiscoverPredictionTimeline.js', () => ({
    DiscoverPredictionTimeline: () => null,
    DiscoverPredictionTimelineFallback: () => null,
}));
vi.mock('#/components/Prediction/WorldCupTimeline.js', () => ({
    WorldCupTimeline: () => null,
    WorldCupTimelineFallback: () => null,
}));

import ActivitiesPage from '#/app/[locale]/(normal)/(home)/(discover)/activities/page.js';
import PostsPage from '#/app/[locale]/(normal)/(home)/(discover)/posts/page.js';
import PredictionPage from '#/app/[locale]/(normal)/(home)/(discover)/prediction/page.js';
import WorldCupFeedPage from '#/app/[locale]/(normal)/(home)/(discover)/world-cup-feed/page.js';

function expectFeedLoadError(element: ReactNode) {
    const html = renderToStaticMarkup(element);
    expect(html).toContain('Something went wrong. Please try again.');
    expect(html).toContain('Refresh');
}

describe('public Home feed page errors', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    test('renders the Home feed fallback when the Posts seed loader fails', async () => {
        loaders.posts.mockRejectedValueOnce(new Error('all providers failed'));

        expectFeedLoadError(await PostsPage({ searchParams: Promise.resolve({}) }));
    });

    test('renders the Home feed fallback when the Activities seed loader fails', async () => {
        loaders.activities.mockRejectedValueOnce(new Error('all providers failed'));

        expectFeedLoadError(
            await ActivitiesPage({
                params: Promise.resolve({ locale: 'en' }),
                searchParams: Promise.resolve({}),
            }),
        );
    });

    test('renders the Home feed fallback when the Prediction seed loader fails', async () => {
        loaders.prediction.mockRejectedValueOnce(new Error('all providers failed'));

        expectFeedLoadError(await PredictionPage({ params: Promise.resolve({ locale: 'en' }) }));
    });

    test('renders the Home feed fallback when the World Cup seed loader fails', async () => {
        loaders.worldCup.mockRejectedValueOnce(new Error('all providers failed'));

        expectFeedLoadError(await WorldCupFeedPage());
    });

    test('does not turn URL resolution failures into feed load failures', async () => {
        const paramsError = new Error('route params failed');
        const searchParamsError = new Error('search params failed');

        await expect(PostsPage({ searchParams: Promise.reject(searchParamsError) })).rejects.toBe(searchParamsError);
        await expect(
            ActivitiesPage({
                params: Promise.reject(paramsError),
                searchParams: Promise.resolve({}),
            }),
        ).rejects.toBe(paramsError);
        await expect(PredictionPage({ params: Promise.reject(paramsError) })).rejects.toBe(paramsError);

        expect(loaders.posts).not.toHaveBeenCalled();
        expect(loaders.activities).not.toHaveBeenCalled();
        expect(loaders.prediction).not.toHaveBeenCalled();
    });
});

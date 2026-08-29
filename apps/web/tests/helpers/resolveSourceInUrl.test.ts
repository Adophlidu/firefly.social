import { Source, SourceInURL, TrendingType } from '@dimensiondev/enums';
import { describe, expect, test } from 'vitest';

import {
    resolveExploreSource,
    resolveExploreSourceInURL,
    resolveNotificationSource,
    resolveProfileSourceInURL,
    resolveSocialSourceInUrl,
    resolveSourceInUrl,
    resolveSourceInUrlForApi,
} from '#/helpers/resolveSourceInUrl.js';

describe('resolveSourceInUrlForApi', () => {
    test('maps Twitter to its API segment (not the X display alias)', () => {
        expect(resolveSourceInUrlForApi(Source.Twitter)).toBe(SourceInURL.Twitter);
    });

    test('maps every social/wallet source to its URL segment', () => {
        expect(resolveSourceInUrlForApi(Source.Farcaster)).toBe(SourceInURL.Farcaster);
        expect(resolveSourceInUrlForApi(Source.Lens)).toBe(SourceInURL.Lens);
        expect(resolveSourceInUrlForApi(Source.Bsky)).toBe(SourceInURL.Bsky);
        expect(resolveSourceInUrlForApi(Source.Wallet)).toBe(SourceInURL.Wallet);
    });

    test('maps Perps onto the Transactions segment', () => {
        expect(resolveSourceInUrlForApi(Source.Perps)).toBe(SourceInURL.Transactions);
    });
});

describe('resolveSourceInUrl', () => {
    test('maps Twitter to the X display alias, unlike resolveSourceInUrlForApi', () => {
        expect(resolveSourceInUrl(Source.Twitter)).toBe(SourceInURL.X);
    });

    test('delegates every other source to resolveSourceInUrlForApi', () => {
        expect(resolveSourceInUrl(Source.Farcaster)).toBe(SourceInURL.Farcaster);
        expect(resolveSourceInUrl(Source.Lens)).toBe(SourceInURL.Lens);
        expect(resolveSourceInUrl(Source.Bsky)).toBe(SourceInURL.Bsky);
    });

    test('emits the canonical Predictions slug, not the redirected Prediction slug', () => {
        expect(resolveSourceInUrl(Source.Prediction)).toBe(SourceInURL.Predictions);
        expect(resolveSourceInUrlForApi(Source.Prediction)).toBe(SourceInURL.Predictions);
    });
});

describe('resolveSocialSourceInUrl', () => {
    test('maps each of the four social sources', () => {
        expect(resolveSocialSourceInUrl(Source.Farcaster)).toBe(SourceInURL.Farcaster);
        expect(resolveSocialSourceInUrl(Source.Lens)).toBe(SourceInURL.Lens);
        expect(resolveSocialSourceInUrl(Source.Bsky)).toBe(SourceInURL.Bsky);
        expect(resolveSocialSourceInUrl(Source.Twitter)).toBe(SourceInURL.Twitter);
    });
});

describe('resolveExploreSourceInURL', () => {
    test('maps Twitter to the X alias for explore', () => {
        expect(resolveExploreSourceInURL(Source.Twitter)).toBe(SourceInURL.X);
    });

    test('passes trending-type segments through unchanged', () => {
        expect(resolveExploreSourceInURL(TrendingType.Newest)).toBe(TrendingType.Newest);
        expect(resolveExploreSourceInURL(TrendingType.Trending)).toBe(TrendingType.Trending);
    });
});

describe('resolveExploreSource', () => {
    test('maps both the X alias and the legacy twitter segment back to Source.Twitter', () => {
        expect(resolveExploreSource(SourceInURL.X)).toBe(Source.Twitter);
        expect(resolveExploreSource(SourceInURL.Twitter)).toBe(Source.Twitter);
    });

    test('passes trending-type segments through unchanged', () => {
        expect(resolveExploreSource(TrendingType.Stocks)).toBe(TrendingType.Stocks);
    });
});

describe('resolveNotificationSource', () => {
    test('maps the X alias back to Source.Twitter', () => {
        expect(resolveNotificationSource(SourceInURL.X)).toBe(Source.Twitter);
    });

    test('maps the notifications-index segment to Source.Notifications', () => {
        expect(resolveNotificationSource(SourceInURL.Notifications)).toBe(Source.Notifications);
    });
});

describe('resolveProfileSourceInURL', () => {
    test('maps Twitter to the X alias for profile pages', () => {
        expect(resolveProfileSourceInURL(Source.Twitter)).toBe(SourceInURL.X);
    });

    test('maps wallet sources', () => {
        expect(resolveProfileSourceInURL(Source.Wallet)).toBe(SourceInURL.Wallet);
        expect(resolveProfileSourceInURL(Source.WalletMix)).toBe(SourceInURL.WalletMix);
    });
});

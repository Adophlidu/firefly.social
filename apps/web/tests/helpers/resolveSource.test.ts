import type { SocialSourceInURL } from '@dimensiondev/enums';
import { FireflyPlatform, SessionType, Source, SourceInURL } from '@dimensiondev/enums';
import { resolveSourceFromFireflyPlatform } from '@dimensiondev/web3/resolvers/resolveSourceFromFireflyPlatform';
import { resolveSocialSource } from '@dimensiondev/web3/resolvers/sourceInUrl';
import { describe, expect, test } from 'vitest';

import {
    resolveSocialSourceFromFireflyPlatform,
    resolveSocialSourceFromUrl,
    resolveSource,
    resolveSourceFromSessionType,
    resolveSourceFromUrl,
    resolveSourceFromUrlNoFallback,
} from '#/helpers/resolveSource.js';

describe('resolveSource', () => {
    test('maps the X alias and the legacy twitter segment to the same Source', () => {
        expect(resolveSource(SourceInURL.X)).toBe(Source.Twitter);
        expect(resolveSource(SourceInURL.Twitter)).toBe(Source.Twitter);
    });

    test('maps both farcaster segment variants to Source.Farcaster', () => {
        expect(resolveSource(SourceInURL.Farcaster)).toBe(Source.Farcaster);
        expect(resolveSource(SourceInURL.FarcasterV2)).toBe(Source.Farcaster);
    });

    test('maps the polymarket segment onto Source.Prediction', () => {
        expect(resolveSource(SourceInURL.Polymarket)).toBe(Source.Prediction);
        expect(resolveSource(SourceInURL.Prediction)).toBe(Source.Prediction);
        expect(resolveSource(SourceInURL.Predictions)).toBe(Source.Prediction);
    });

    test('throws for a segment with no mapping', () => {
        expect(() => resolveSource('not-a-real-segment' as SourceInURL)).toThrow();
    });
});

describe('resolveSourceFromUrl', () => {
    test('resolves a valid segment', () => {
        expect(resolveSourceFromUrl(SourceInURL.Lens)).toBe(Source.Lens);
    });

    test('falls back to Farcaster for an unrecognized segment instead of throwing', () => {
        expect(resolveSourceFromUrl('totally-bogus')).toBe(Source.Farcaster);
    });
});

describe('resolveSourceFromUrlNoFallback', () => {
    test('returns null instead of throwing or falling back for an unrecognized segment', () => {
        expect(resolveSourceFromUrlNoFallback('totally-bogus')).toBeNull();
    });

    test('returns null for a missing segment', () => {
        expect(resolveSourceFromUrlNoFallback(undefined)).toBeNull();
        expect(resolveSourceFromUrlNoFallback(null)).toBeNull();
    });

    test('resolves a valid segment', () => {
        expect(resolveSourceFromUrlNoFallback(SourceInURL.Bsky)).toBe(Source.Bsky);
    });

    test('resolves both the current and legacy prediction segments', () => {
        expect(resolveSourceFromUrlNoFallback(SourceInURL.Predictions)).toBe(Source.Prediction);
        expect(resolveSourceFromUrlNoFallback(SourceInURL.Prediction)).toBe(Source.Prediction);
        expect(resolveSourceFromUrl(SourceInURL.Predictions)).toBe(Source.Prediction);
        expect(resolveSourceFromUrl(SourceInURL.Prediction)).toBe(Source.Prediction);
    });
});

describe('resolveSocialSource', () => {
    test('maps the X alias to Source.Twitter', () => {
        expect(resolveSocialSource(SourceInURL.X)).toBe(Source.Twitter);
    });

    test('throws for a non-social segment', () => {
        expect(() => resolveSocialSource(SourceInURL.Wallet as SocialSourceInURL)).toThrow();
    });
});

describe('resolveSocialSourceFromUrl', () => {
    test('falls back to Farcaster for an unrecognized or non-social segment', () => {
        expect(resolveSocialSourceFromUrl('totally-bogus')).toBe(Source.Farcaster);
        expect(resolveSocialSourceFromUrl(SourceInURL.Wallet)).toBe(Source.Farcaster);
    });

    test('resolves a valid social segment', () => {
        expect(resolveSocialSourceFromUrl(SourceInURL.Bsky)).toBe(Source.Bsky);
    });
});

describe('resolveSourceFromSessionType', () => {
    test('maps every session type to its profile source', () => {
        expect(resolveSourceFromSessionType(SessionType.Farcaster)).toBe(Source.Farcaster);
        expect(resolveSourceFromSessionType(SessionType.FireflyLens)).toBe(Source.FireflyLens);
        expect(resolveSourceFromSessionType(SessionType.Email)).toBe(Source.Email);
    });
});

describe('resolveSourceFromFireflyPlatform', () => {
    test('maps both Polymarket and Prediction platforms onto Source.Prediction', () => {
        expect(resolveSourceFromFireflyPlatform(FireflyPlatform.Polymarket)).toBe(Source.Prediction);
        expect(resolveSourceFromFireflyPlatform(FireflyPlatform.Prediction)).toBe(Source.Prediction);
        expect(resolveSourceFromFireflyPlatform(FireflyPlatform.BetsPMEvent)).toBe(Source.Prediction);
    });

    test('maps the token platform onto Source.Tokens', () => {
        expect(resolveSourceFromFireflyPlatform(FireflyPlatform.Token)).toBe(Source.Tokens);
    });
});

describe('resolveSocialSourceFromFireflyPlatform', () => {
    test('narrows a social platform through unchanged', () => {
        expect(resolveSocialSourceFromFireflyPlatform(FireflyPlatform.Lens)).toBe(Source.Lens);
    });

    test('narrows a non-social platform down to the Farcaster default', () => {
        expect(resolveSocialSourceFromFireflyPlatform(FireflyPlatform.Wallet)).toBe(Source.Farcaster);
    });
});

import { FireflyPlatform, Source, SourceInURL } from '@dimensiondev/enums';
import { resolveSourceFromFireflyPlatform } from '@dimensiondev/web3/resolvers/resolveSourceFromFireflyPlatform';
import {
    resolveProfileSourceInURL,
    resolveSocialSourceInUrl,
    resolveSourceInUrlForApi,
} from '@dimensiondev/web3/resolvers/sourceInUrl';
import { describe, expect, it } from 'vitest';

// Smoke coverage for the resolvers apps/wallet used to keep in its own copy of
// helpers/resolveSourceInUrl.ts and helpers/resolveSource.ts. Asserts the shared
// lookup tables still answer exactly what the wallet copies answered.
describe('resolveProfileSourceInURL', () => {
    it('maps Twitter to the X alias and keeps the wallet segments', () => {
        expect(resolveProfileSourceInURL(Source.Farcaster)).toBe(SourceInURL.Farcaster);
        expect(resolveProfileSourceInURL(Source.Lens)).toBe(SourceInURL.Lens);
        expect(resolveProfileSourceInURL(Source.Bsky)).toBe(SourceInURL.Bsky);
        expect(resolveProfileSourceInURL(Source.Twitter)).toBe(SourceInURL.X);
        expect(resolveProfileSourceInURL(Source.Wallet)).toBe(SourceInURL.Wallet);
        expect(resolveProfileSourceInURL(Source.WalletMix)).toBe(SourceInURL.WalletMix);
    });
});

describe('resolveSocialSourceInUrl', () => {
    it('maps Twitter to the API segment, not the X alias', () => {
        expect(resolveSocialSourceInUrl(Source.Farcaster)).toBe(SourceInURL.Farcaster);
        expect(resolveSocialSourceInUrl(Source.Lens)).toBe(SourceInURL.Lens);
        expect(resolveSocialSourceInUrl(Source.Bsky)).toBe(SourceInURL.Bsky);
        expect(resolveSocialSourceInUrl(Source.Twitter)).toBe(SourceInURL.Twitter);
    });
});

describe('resolveSourceInUrlForApi', () => {
    it('maps Twitter to the API segment and Perps onto the Transactions segment', () => {
        expect(resolveSourceInUrlForApi(Source.Twitter)).toBe(SourceInURL.Twitter);
        expect(resolveSourceInUrlForApi(Source.Prediction)).toBe(SourceInURL.Predictions);
        expect(resolveSourceInUrlForApi(Source.Polymarket)).toBe(SourceInURL.Polymarket);
        expect(resolveSourceInUrlForApi(Source.Perps)).toBe(SourceInURL.Transactions);
    });
});

describe('resolveSourceFromFireflyPlatform', () => {
    it('collapses every prediction platform onto Source.Prediction', () => {
        expect(resolveSourceFromFireflyPlatform(FireflyPlatform.Polymarket)).toBe(Source.Prediction);
        expect(resolveSourceFromFireflyPlatform(FireflyPlatform.Prediction)).toBe(Source.Prediction);
        expect(resolveSourceFromFireflyPlatform(FireflyPlatform.BetsPMEvent)).toBe(Source.Prediction);
    });

    it('maps the social and asset platforms', () => {
        expect(resolveSourceFromFireflyPlatform(FireflyPlatform.Farcaster)).toBe(Source.Farcaster);
        expect(resolveSourceFromFireflyPlatform(FireflyPlatform.Lens)).toBe(Source.Lens);
        expect(resolveSourceFromFireflyPlatform(FireflyPlatform.Twitter)).toBe(Source.Twitter);
        expect(resolveSourceFromFireflyPlatform(FireflyPlatform.Bsky)).toBe(Source.Bsky);
        expect(resolveSourceFromFireflyPlatform(FireflyPlatform.Firefly)).toBe(Source.Firefly);
        expect(resolveSourceFromFireflyPlatform(FireflyPlatform.Article)).toBe(Source.Article);
        expect(resolveSourceFromFireflyPlatform(FireflyPlatform.Wallet)).toBe(Source.Wallet);
        expect(resolveSourceFromFireflyPlatform(FireflyPlatform.Token)).toBe(Source.Tokens);
        expect(resolveSourceFromFireflyPlatform(FireflyPlatform.DAOs)).toBe(Source.DAOs);
    });
});

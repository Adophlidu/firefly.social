import { Source, SourceInURL } from '@dimensiondev/enums';
import { describe, expect, test } from 'vitest';

import { narrowToSocialSource, narrowToSocialSourceInURL } from '#/helpers/narrowToSocialSource.js';

describe('narrowToSocialSource', () => {
    test('passes the four social sources through unchanged', () => {
        expect(narrowToSocialSource(Source.Farcaster)).toBe(Source.Farcaster);
        expect(narrowToSocialSource(Source.Lens)).toBe(Source.Lens);
        expect(narrowToSocialSource(Source.Twitter)).toBe(Source.Twitter);
        expect(narrowToSocialSource(Source.Bsky)).toBe(Source.Bsky);
    });

    test('narrows Firefly to Farcaster and FireflyLens to Lens', () => {
        expect(narrowToSocialSource(Source.Firefly)).toBe(Source.Farcaster);
        expect(narrowToSocialSource(Source.FireflyLens)).toBe(Source.Lens);
    });

    test('defaults every non-social source to Farcaster', () => {
        expect(narrowToSocialSource(Source.Wallet)).toBe(Source.Farcaster);
        expect(narrowToSocialSource(Source.Prediction)).toBe(Source.Farcaster);
        expect(narrowToSocialSource(Source.Swap)).toBe(Source.Farcaster);
    });
});

describe('narrowToSocialSourceInURL', () => {
    test('collapses the X alias down to the Twitter segment', () => {
        expect(narrowToSocialSourceInURL(SourceInURL.X)).toBe(SourceInURL.Twitter);
    });

    test('narrows Firefly/FireflyLens segments the same way as the Source variant', () => {
        expect(narrowToSocialSourceInURL(SourceInURL.Firefly)).toBe(SourceInURL.Farcaster);
        expect(narrowToSocialSourceInURL(SourceInURL.FireflyLens)).toBe(SourceInURL.Lens);
    });

    test('defaults every non-social segment to the Farcaster segment', () => {
        expect(narrowToSocialSourceInURL(SourceInURL.Wallet)).toBe(SourceInURL.Farcaster);
        expect(narrowToSocialSourceInURL(SourceInURL.Prediction)).toBe(SourceInURL.Farcaster);
        expect(narrowToSocialSourceInURL(SourceInURL.Predictions)).toBe(SourceInURL.Farcaster);
    });
});

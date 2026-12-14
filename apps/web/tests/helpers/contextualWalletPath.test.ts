import { beforeEach, describe, expect, it } from 'vitest';

import {
    getContextualWalletPathForPathname,
    getRegisteredContextualWalletPath,
    setContextualWalletPathGetter,
} from '#/helpers/contextualWalletPath.js';

function perpsPathParams(path?: string) {
    if (!path) return null;
    const url = new URL(path, 'https://firefly.social');
    return {
        kind: url.searchParams.get('kind'),
        coin: url.searchParams.get('coin'),
        direction: url.searchParams.get('direction'),
        openId: url.searchParams.get('openId'),
        requestId: url.searchParams.get('requestId'),
    };
}

describe('getContextualWalletPathForPathname', () => {
    describe('prediction surfaces map to the Prediction Profile', () => {
        it.each([
            ['/predictions'],
            ['/predictions/'],
            ['/predictions/category'],
            ['/predictions/category/trending'],
            ['/predictions/category/sports/nba'],
            ['/explore/prediction'],
            ['/explore/prediction/crypto'],
            ['/following/predictions'],
        ])('%s -> /bet', (pathname) => {
            expect(getContextualWalletPathForPathname(pathname)).toBe('/bet');
        });
    });

    describe('non-matching prediction-adjacent paths stay undefined', () => {
        it.each([
            ['/predictions/leaderboard'],
            ['/predictions/xyz'],
            ['/following/predictions/extra'],
            ['/following/posts'],
            ['/explore'],
            ['/explore/social'],
            ['/profile'], // wallet opens normally
            ['/polymarket/event/some-event'], // data-driven via the registered getter, not pathname
        ])('%s -> undefined', (pathname) => {
            expect(getContextualWalletPathForPathname(pathname)).toBeUndefined();
        });
    });

    describe('locale prefix and trailing slash normalization', () => {
        it('strips a locale prefix on prediction surfaces', () => {
            expect(getContextualWalletPathForPathname('/zh-Hans/predictions')).toBe('/bet');
            expect(getContextualWalletPathForPathname('/zh-Hant/following/predictions')).toBe('/bet');
        });

        it('strips a locale prefix on perps surfaces', () => {
            // Assert the place-order shape directly (not against the bare form) so a regression
            // that makes BOTH return undefined can't pass vacuously.
            expect(perpsPathParams(getContextualWalletPathForPathname('/zh-Hans/perpetuals/ETH'))).toMatchObject({
                kind: 'place-order',
                coin: 'ETH-USDC',
                direction: 'buy',
            });
        });

        it('ignores trailing slashes', () => {
            expect(getContextualWalletPathForPathname('/explore/prediction/')).toBe('/bet');
            expect(getContextualWalletPathForPathname('/predictions/')).toBe('/bet');
        });
    });

    describe('perps market routes map to a Buy/Long place-order intent', () => {
        it('extracts and upper-cases the route coin', () => {
            expect(perpsPathParams(getContextualWalletPathForPathname('/perpetuals/ETH'))).toMatchObject({
                kind: 'place-order',
                coin: 'ETH-USDC',
                direction: 'buy',
            });
        });

        it('decodes an encoded route segment', () => {
            expect(perpsPathParams(getContextualWalletPathForPathname('/perpetuals/%45TH'))).toMatchObject({
                coin: 'ETH-USDC',
            });
        });

        it('returns undefined for an invalid (undecodable) segment', () => {
            expect(getContextualWalletPathForPathname('/perpetuals/%')).toBeUndefined();
        });

        it('returns undefined for segments the page itself 404s on', () => {
            // Already -USDC-suffixed and deeper paths both fail resolvePerpsMarketRouteParam.
            expect(getContextualWalletPathForPathname('/perpetuals/BTC-USDC')).toBeUndefined();
            expect(getContextualWalletPathForPathname('/perpetuals/x/y')).toBeUndefined();
        });

        it('carries distinct openId and requestId identifiers', () => {
            const params = perpsPathParams(getContextualWalletPathForPathname('/perpetuals/BTC'));
            expect(params?.openId).toMatch(/^[0-9a-f-]{36}$/);
            expect(params?.requestId).toMatch(/^[0-9a-f-]{36}$/);
            expect(params?.openId).not.toBe(params?.requestId);
        });

        it('ignores a bare /perpetuals path (no coin segment)', () => {
            expect(getContextualWalletPathForPathname('/perpetuals')).toBeUndefined();
        });
    });
});

describe('cards surfaces map to the Cards account page', () => {
    it.each([['/cards'], ['/cards/'], ['/zh-Hans/cards'], ['/cards/pack/pandora-28'], ['/cards/card/123']])(
        '%s -> /cards',
        (pathname) => {
            expect(getContextualWalletPathForPathname(pathname)).toBe('/cards');
        },
    );

    it('ignores look-alike paths', () => {
        expect(getContextualWalletPathForPathname('/cardshop')).toBeUndefined();
    });
});

describe('registered contextual wallet path getter', () => {
    // The getter lives in a module singleton — reset it so each case is order-independent.
    beforeEach(() => {
        setContextualWalletPathGetter(undefined);
    });

    it('returns undefined when nothing is registered', () => {
        expect(getRegisteredContextualWalletPath()).toBeUndefined();
    });

    it('returns the value from the registered getter', () => {
        setContextualWalletPathGetter(() => '/bet/event/will-x-happen?outcome=0');
        expect(getRegisteredContextualWalletPath()).toBe('/bet/event/will-x-happen?outcome=0');
    });

    it('is invoked lazily at read time', () => {
        let value = '/bet';
        setContextualWalletPathGetter(() => value);
        value = '/perps?kind=place-order';
        expect(getRegisteredContextualWalletPath()).toBe('/perps?kind=place-order');
    });

    it('clears the registration on undefined', () => {
        setContextualWalletPathGetter(() => '/bet');
        setContextualWalletPathGetter(undefined);
        expect(getRegisteredContextualWalletPath()).toBeUndefined();
    });
});

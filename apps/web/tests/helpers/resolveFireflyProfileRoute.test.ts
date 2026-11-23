import { describe, expect, it } from 'vitest';

import { FireflyAssetsFilter, FireflyProfileTab, FireflyTradesFilter } from '#/constants/fireflyProfile.js';
import { resolveFireflyProfileRoute } from '#/helpers/resolveFireflyProfileRoute.js';

describe('resolveFireflyProfileRoute', () => {
    it('keeps valid segments', () => {
        expect(resolveFireflyProfileRoute('trades', 'predictions')).toEqual({
            tab: FireflyProfileTab.Trades,
            filter: FireflyTradesFilter.Predictions,
        });
        expect(resolveFireflyProfileRoute('assets', 'perps')).toEqual({
            tab: FireflyProfileTab.Assets,
            filter: FireflyAssetsFilter.Perps,
        });
        expect(resolveFireflyProfileRoute('trades')).toEqual({ tab: FireflyProfileTab.Trades });
    });

    it('lowercases segments', () => {
        expect(resolveFireflyProfileRoute('Trades', 'PERPS')).toEqual({
            tab: FireflyProfileTab.Trades,
            filter: FireflyTradesFilter.Perps,
        });
        expect(resolveFireflyProfileRoute('PORTFOLIO')).toEqual({ tab: FireflyProfileTab.Portfolio });
    });

    it('falls back to Portfolio for an unknown tab', () => {
        expect(resolveFireflyProfileRoute('wallet', 'perps')).toEqual({ tab: FireflyProfileTab.Portfolio });
    });

    it('falls back to the default sub-tab for an unknown or mismatched filter', () => {
        expect(resolveFireflyProfileRoute('assets', 'tokens')).toEqual({ tab: FireflyProfileTab.Assets });
        expect(resolveFireflyProfileRoute('trades', 'stocks')).toEqual({ tab: FireflyProfileTab.Trades });
    });
});

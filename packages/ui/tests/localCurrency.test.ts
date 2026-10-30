import { CurrencyType } from '@dimensiondev/enums';
import { describe, expect, it } from 'vitest';

import { formatLocalAmount, resolveLocalCurrency } from '#/localCurrency.js';
import { parseUsdRates } from '#/usdRate.js';

describe('resolveLocalCurrency', () => {
    it('maps the language region to a supported fiat currency', () => {
        expect(resolveLocalCurrency('zh-CN')).toBe(CurrencyType.CNY);
        expect(resolveLocalCurrency('zh-HK')).toBe(CurrencyType.HKD);
        expect(resolveLocalCurrency('ja')).toBe(CurrencyType.JPY);
        expect(resolveLocalCurrency('de-DE')).toBe(CurrencyType.EUR);
        expect(resolveLocalCurrency('fr')).toBe(CurrencyType.EUR);
    });

    it('falls back to USD for other regions and bad input', () => {
        expect(resolveLocalCurrency('en-US')).toBe(CurrencyType.USD);
        expect(resolveLocalCurrency('en-GB')).toBe(CurrencyType.USD);
        expect(resolveLocalCurrency('zh-TW')).toBe(CurrencyType.USD);
        expect(resolveLocalCurrency(undefined)).toBe(CurrencyType.USD);
        expect(resolveLocalCurrency('not a tag!')).toBe(CurrencyType.USD);
    });
});

describe('formatLocalAmount', () => {
    const usd = { currency: CurrencyType.USD, rate: 1, locale: 'en' } as const;

    it('keeps the USD text the cards printed before', () => {
        expect(formatLocalAmount(3512.4, usd)).toBe('$3,512.40');
        expect(formatLocalAmount(0.00000123, usd)).toBe('$0.0{5}123');
        expect(formatLocalAmount(1_234_567, { ...usd, compact: true })).toBe('$1.23M');
    });

    it('converts and uses the currency symbol of the locale', () => {
        expect(formatLocalAmount(100, { currency: CurrencyType.CNY, rate: 7.1, locale: 'zh-Hans' })).toBe('¥710');
        expect(formatLocalAmount(100, { currency: CurrencyType.EUR, rate: 0.9, locale: 'en' })).toBe('€90');
        expect(
            formatLocalAmount(2_000_000, { currency: CurrencyType.HKD, rate: 7.8, locale: 'en', compact: true }),
        ).toBe('HK$15.6M');
    });

    it('drops JPY decimals above one yen', () => {
        expect(formatLocalAmount(10.5, { currency: CurrencyType.JPY, rate: 150.3, locale: 'ja' })).toBe('￥1,578');
    });
});

describe('parseUsdRates', () => {
    it('turns BTC-based rates into units per USD', () => {
        const rates = parseUsdRates({
            rates: { usd: { value: 100_000 }, cny: { value: 710_000 }, eur: { value: 'x' } },
        });
        expect(rates).toEqual({ cny: 7.1 });
    });

    it('returns nothing without a USD entry', () => {
        expect(parseUsdRates({ rates: { cny: { value: 1 } } })).toEqual({});
        expect(parseUsdRates(null)).toEqual({});
    });
});

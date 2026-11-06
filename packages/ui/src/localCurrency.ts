import { CurrencyType } from '@dimensiondev/enums';
import { formatMarketCap } from '@dimensiondev/utils/formatMarketCap';
import { formatPrice } from '@dimensiondev/utils/formatPrice';

export type LocalCurrencyType =
    | CurrencyType.USD
    | CurrencyType.CNY
    | CurrencyType.HKD
    | CurrencyType.JPY
    | CurrencyType.EUR
    | CurrencyType.KRW;

const EUROZONE = new Set([
    'AT',
    'BE',
    'CY',
    'DE',
    'EE',
    'ES',
    'FI',
    'FR',
    'GR',
    'HR',
    'IE',
    'IT',
    'LT',
    'LU',
    'LV',
    'MT',
    'NL',
    'PT',
    'SI',
    'SK',
]);

function regionCurrency(region: string | undefined): LocalCurrencyType {
    if (region === 'CN') return CurrencyType.CNY;
    if (region === 'HK') return CurrencyType.HKD;
    if (region === 'JP') return CurrencyType.JPY;
    if (region === 'KR') return CurrencyType.KRW;
    if (region && EUROZONE.has(region)) return CurrencyType.EUR;
    return CurrencyType.USD;
}

/** The reader's currency from a BCP 47 language tag (the UI locale); USD when unknown. */
export function resolveLocalCurrency(language: string | undefined): LocalCurrencyType {
    if (!language) return CurrencyType.USD;

    try {
        return regionCurrency(new Intl.Locale(language).maximize().region);
    } catch {
        return CurrencyType.USD;
    }
}

function currencySymbol(currency: LocalCurrencyType, locale: string): string {
    if (currency === CurrencyType.USD) return '$';

    try {
        const parts = new Intl.NumberFormat(locale, {
            style: 'currency',
            currency: currency.toUpperCase(),
            currencyDisplay: 'symbol',
        }).formatToParts(0);
        return parts.find((part) => part.type === 'currency')?.value ?? currency.toUpperCase();
    } catch {
        return currency.toUpperCase();
    }
}

export interface FormatLocalAmountOptions {
    currency: LocalCurrencyType;
    /** Units of `currency` per USD. */
    rate: number;
    locale: string;
    /** Abbreviate to K/M/B like market caps. */
    compact?: boolean;
    /** Fraction digits for compact amounts. */
    digits?: number;
}

/**
 * A USD amount shown in `currency`, as a shrank string (`0.0{5}12`, see ShrankPrice).
 * With USD and rate 1 it is the same text the cards printed before.
 */
export function formatLocalAmount(
    usd: number,
    { currency, rate, locale, compact, digits = 2 }: FormatLocalAmountOptions,
) {
    const value = usd * rate;
    const symbol = currencySymbol(currency, locale);
    if (compact) return formatMarketCap(value, digits, symbol);
    // JPY and KRW have no minor unit in everyday use.
    const zeroDecimals = (currency === CurrencyType.JPY || currency === CurrencyType.KRW) && Math.abs(value) >= 1;
    return `${symbol}${formatPrice(value, zeroDecimals ? 0 : undefined) ?? '-'}`;
}

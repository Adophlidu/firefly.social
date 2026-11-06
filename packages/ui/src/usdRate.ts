import { COINGECKO_ROOT_URL } from '@dimensiondev/constants/static';
import { CurrencyType } from '@dimensiondev/enums';
import { useEffect, useState } from 'react';

import type { LocalCurrencyType } from '#/localCurrency.js';

/** Rates move slowly enough for display; one request serves every amount on the page. */
const RATE_TTL_MS = 10 * 60_000;

type UsdRates = Partial<Record<LocalCurrencyType, number>>;

let cached: { at: number; rates: Promise<UsdRates> } | null = null;

function isPlainObject(value: unknown): value is Record<string, unknown> {
    return value !== null && typeof value === 'object' && !Array.isArray(value);
}

/** CoinGecko quotes every unit per 1 BTC; dividing by the USD entry gives units per 1 USD. */
export function parseUsdRates(body: unknown): UsdRates {
    const rates = isPlainObject(body) && isPlainObject(body.rates) ? body.rates : {};
    const valueOf = (key: string) => {
        const entry = rates[key];
        const value = isPlainObject(entry) ? entry.value : undefined;
        return typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : undefined;
    };
    const usd = valueOf(CurrencyType.USD);
    if (!usd) return {};
    const result: UsdRates = {};
    for (const currency of [
        CurrencyType.CNY,
        CurrencyType.HKD,
        CurrencyType.JPY,
        CurrencyType.EUR,
        CurrencyType.KRW,
    ] as const) {
        const value = valueOf(currency);
        if (value) result[currency] = value / usd;
    }

    return result;
}

async function fetchUsdRates(): Promise<UsdRates> {
    const response = await fetch(`${COINGECKO_ROOT_URL}/exchange_rates`);
    if (!response.ok) throw new Error(`Exchange rates request failed (${response.status})`);
    return parseUsdRates(await response.json());
}

function getUsdRates(): Promise<UsdRates> {
    if (cached && Date.now() - cached.at < RATE_TTL_MS) return cached.rates;
    const rates = fetchUsdRates();
    cached = { at: Date.now(), rates };
    // A failed request is not kept, so the next amount that mounts retries.
    rates.catch(() => {
        if (cached?.rates === rates) cached = null;
    });
    return rates;
}

/** Units of `currency` per USD; undefined until loaded or when unavailable, so callers keep USD. */
export function useUsdRate(currency: LocalCurrencyType): number | undefined {
    const [rate, setRate] = useState<{ currency: LocalCurrencyType; value: number }>();

    useEffect(() => {
        if (currency === CurrencyType.USD) return;
        let active = true;
        void getUsdRates().then(
            (rates) => {
                const value = rates[currency];
                if (active && value) setRate({ currency, value });
            },
            () => undefined,
        );
        return () => {
            active = false;
        };
    }, [currency]);

    if (currency === CurrencyType.USD) return 1;
    return rate?.currency === currency ? rate.value : undefined;
}

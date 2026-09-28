import { keepPreviousData, useQuery } from '@tanstack/react-query';
import type { Address } from 'viem';

export const PORTFOLIO_RANGES = ['1D', '1W', '1M', '1Y', 'ALL'] as const;
export type PortfolioRange = (typeof PORTFOLIO_RANGES)[number];

export interface PortfolioValueHistory {
    /**
     * Value history for the requested range, oldest first. `null` means no
     * data: no account passed, the fetch failed or the response was empty —
     * callers hide the chart.
     */
    series: readonly number[] | null;
    range: PortfolioRange;
}

interface ValuePoint {
    user: string;
    value: number;
    timestamp?: number;
}

/** data-api /value intervals map 1:1 onto the chart range pills. */
const RANGE_PARAMS: Record<PortfolioRange, { interval: string; fidelity: string }> = {
    '1D': { interval: '1d', fidelity: '1h' },
    '1W': { interval: '1w', fidelity: '6h' },
    '1M': { interval: '1m', fidelity: '1d' },
    '1Y': { interval: '1y', fidelity: '1w' },
    ALL: { interval: 'all', fidelity: '1d' },
};

async function fetchValueHistory(address: Address, range: PortfolioRange, signal?: AbortSignal) {
    const params = RANGE_PARAMS[range];
    const url = new URL('https://data-api.polymarket.com/value');
    url.searchParams.set('user', address);
    url.searchParams.set('interval', params.interval);
    url.searchParams.set('fidelity', params.fidelity);
    const response = await fetch(url, { signal });
    if (!response.ok) return null;
    const points = (await response.json()) as ValuePoint[] | null;
    if (!points?.length) return null;
    return points
        .slice()
        .sort((a, b) => (a.timestamp ?? 0) - (b.timestamp ?? 0))
        .map((point) => point.value);
}

/**
 * Portfolio value history for a sub-account. Only the Polymarket proxy has a
 * source today (public data-api /value, same feed as the Polymarket profile
 * chart); other sub-accounts get `null` until their history endpoints land
 * (FW-8181 follow-up).
 */
export function usePortfolioValueHistory(range: PortfolioRange = '1D', historyUser?: Address): PortfolioValueHistory {
    const { data } = useQuery({
        queryKey: ['polymarket-value-history', historyUser, range],
        enabled: !!historyUser,
        staleTime: 60_000,
        retry: 1,
        placeholderData: keepPreviousData,
        queryFn: ({ signal }) => (historyUser ? fetchValueHistory(historyUser, range, signal) : null),
    });
    return { series: data ?? null, range };
}

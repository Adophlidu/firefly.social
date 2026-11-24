import type { PerpsLeaderboardWindow } from '#/helpers/perps/buildPerpsLeaderboard.js';

type PortfolioHistory = Array<[timestamp: number, value: string]>;

/** The shape of Hyperliquid's `portfolio` info response: one entry per period. */
export type PerpsPortfolioPeriods = Array<
    [period: string, data: { accountValueHistory: PortfolioHistory; pnlHistory: PortfolioHistory }]
>;

export type PerpsPortfolioMetric = 'pnl' | 'accountValue';

export interface PerpsPortfolioSeries {
    /** Chart points; `timestamp` is in unix seconds, like the wallet portfolio chart. */
    points: Array<{ timestamp: number; value: string }>;
    /** Last value minus the first: the PnL made in the window, or how much the account value moved. */
    change: number;
    /** The most recent value. */
    latest: number;
}

// The perps-only periods: `day`, `week`, ... also count spot and vault balances.
const PERPS_PERIOD: Record<PerpsLeaderboardWindow, string> = {
    day: 'perpDay',
    week: 'perpWeek',
    month: 'perpMonth',
    allTime: 'perpAllTime',
};

/** Picks one window and one metric out of a `portfolio` response; undefined when it has no points. */
export function selectPerpsPortfolioSeries(
    periods: PerpsPortfolioPeriods | undefined,
    window: PerpsLeaderboardWindow,
    metric: PerpsPortfolioMetric,
): PerpsPortfolioSeries | undefined {
    const data = periods?.find(([period]) => period === PERPS_PERIOD[window])?.[1];
    const history = metric === 'pnl' ? data?.pnlHistory : data?.accountValueHistory;
    const points = (history ?? [])
        .filter(([, value]) => Number.isFinite(Number(value)))
        .map(([timestamp, value]) => ({ timestamp: timestamp / 1000, value }));
    if (!points.length) return undefined;

    const first = Number(points[0].value);
    const latest = Number(points[points.length - 1].value);
    return { points, change: latest - first, latest };
}

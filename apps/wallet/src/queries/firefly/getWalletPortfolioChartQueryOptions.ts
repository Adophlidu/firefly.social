import { keepPreviousData, queryOptions } from '@tanstack/react-query';

import type { PortfolioAccountType, PortfolioRange } from '#/providers/types/Firefly.js';
import { normalizeWalletAddress } from '#/queries/firefly/getWalletPortfolioSummaryQueryOptions.js';
import { getFireflyEndpoint } from '#/store/fireflyEndpoint.js';

/** `/v1/wallet/portfolio/chart` for one account and range; `keepPreviousData` holds the old line across range switches. */
export function getWalletPortfolioChartQueryOptions(
    address: string | undefined,
    accountType: PortfolioAccountType | undefined,
    range: PortfolioRange,
) {
    const addr = address ? normalizeWalletAddress(address) : undefined;
    return queryOptions({
        enabled: Boolean(addr && accountType),
        queryKey: ['wallet-portfolio-chart', addr, accountType, range],
        staleTime: range === '1D' ? 60_000 : 300_000,
        retry: 1,
        placeholderData: keepPreviousData,
        async queryFn({ signal }) {
            return getFireflyEndpoint().getWalletPortfolioChart(addr!, accountType!, range, signal);
        },
    });
}

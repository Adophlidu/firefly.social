import { isValidAddressSolana } from '@dimensiondev/web3/utils/isValidAddress';
import { queryOptions } from '@tanstack/react-query';

import type {
    PortfolioAccountType,
    WalletPortfolioAccount,
    WalletPortfolioSummaryData,
} from '#/providers/types/Firefly.js';
import { getFireflyEndpoint } from '#/store/fireflyEndpoint.js';

/** Lowercase EVM addresses so checksummed variants cannot split the cache; Solana base58 stays as-is. */
export function normalizeWalletAddress(address: string): string {
    return isValidAddressSolana(address) ? address : address.toLowerCase();
}

const ACCOUNT_BUCKETS: Record<PortfolioAccountType, 'total_assets' | 'tokens' | 'predictions' | 'perps'> = {
    total: 'total_assets',
    tokens: 'tokens',
    predictions: 'predictions',
    perps: 'perps',
};

/**
 * One bucket of `/v1/wallet/portfolio/summary`. The query key carries only the
 * address so the wallets home and every sub-account page share a single fetch;
 * `select` projects the requested bucket.
 */
export function getWalletPortfolioSummaryQueryOptions(address: string | undefined, accountType: PortfolioAccountType) {
    const addr = address ? normalizeWalletAddress(address) : undefined;
    return queryOptions({
        enabled: Boolean(addr),
        queryKey: ['wallet-portfolio-summary', addr],
        staleTime: 60_000,
        retry: 1,
        async queryFn({ signal }) {
            return getFireflyEndpoint().getWalletPortfolioSummary(addr!, signal);
        },
        select: (summary: WalletPortfolioSummaryData): WalletPortfolioAccount => summary[ACCOUNT_BUCKETS[accountType]],
    });
}

import { resolveFireflyResponseData } from '@dimensiondev/utils/resolveFireflyResponseData';
import { isValidAddressSolana } from '@dimensiondev/web3/utils/isValidAddress';
import urlcat from 'urlcat';

import { fetchJson } from '#/helpers/fetchJson.js';
import type {
    GetWalletPortfolioChartResponse,
    GetWalletPortfolioSummaryResponse,
    PortfolioAccountType,
    PortfolioRange,
} from '#/providers/types/Firefly.js';
import { settings } from '#/settings/index.js';

/** Lowercase EVM so checksummed variants share the server cache; base58 stays as-is (matches apps/wallet). */
function normalizePortfolioAddress(address: string) {
    return isValidAddressSolana(address) ? address : address.toLowerCase();
}

/** Per-account USD value and 24h PnL; public, no session needed. */
export async function getWalletPortfolioSummary(address: string) {
    const url = urlcat(settings.FIREFLY_ROOT_URL, '/v1/wallet/portfolio/summary', {
        address: normalizePortfolioAddress(address),
    });
    return resolveFireflyResponseData(await fetchJson<GetWalletPortfolioSummaryResponse>(url));
}

export async function getWalletPortfolioChart(
    address: string,
    accountType: PortfolioAccountType,
    range: PortfolioRange,
) {
    const url = urlcat(settings.FIREFLY_ROOT_URL, '/v1/wallet/portfolio/chart', {
        address: normalizePortfolioAddress(address),
        account_type: accountType,
        range,
    });
    return resolveFireflyResponseData(await fetchJson<GetWalletPortfolioChartResponse>(url));
}

import { resolveFireflyResponseData } from '@dimensiondev/utils/resolveFireflyResponseData';
import { isValidAddressSolana } from '@dimensiondev/web3/utils/isValidAddress';
import urlcat from 'urlcat';

import { fetchJson } from '#/helpers/fetchJson.js';
import type { GetWalletPortfolioSummaryResponse } from '#/providers/types/Firefly.js';
import { settings } from '#/settings/index.js';

/** Total portfolio USD value from the backend summary (total_assets includes tokens, predictions and perps). */
export async function getWalletPortfolioTotalValue(address: string) {
    const url = urlcat(settings.FIREFLY_ROOT_URL, '/v1/wallet/portfolio/summary', {
        // Lowercase EVM so checksummed variants hit the same server cache, matching apps/wallet's normalize; base58 stays as-is.
        address: isValidAddressSolana(address) ? address : address.toLowerCase(),
    });
    const res = await fetchJson<GetWalletPortfolioSummaryResponse>(url);
    return resolveFireflyResponseData(res)?.total_assets.usd_value ?? '0';
}

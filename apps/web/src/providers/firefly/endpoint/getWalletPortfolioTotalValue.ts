import { getWalletPortfolioSummary } from '#/providers/firefly/endpoint/getWalletPortfolio.js';

/** Total portfolio USD value from the backend summary (total_assets includes tokens, predictions and perps). */
export async function getWalletPortfolioTotalValue(address: string) {
    return (await getWalletPortfolioSummary(address))?.total_assets.usd_value ?? '0';
}

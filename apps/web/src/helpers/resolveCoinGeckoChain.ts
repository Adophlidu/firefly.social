import { createLookupTableResolver } from '@dimensiondev/utils/createLookupTableResolver';

import { COINGECKO_CHAIN_ID_BY_SLUG } from '#/helpers/resolveCoinGeckoChainId.js';

const COINGECKO_SLUG_BY_CHAIN_ID: Record<number, string> = Object.fromEntries(
    Object.entries(COINGECKO_CHAIN_ID_BY_SLUG).map(([slug, chainId]) => [chainId, slug]),
);

export const resolveCoinGeckoChain = createLookupTableResolver<number, string | undefined>(
    COINGECKO_SLUG_BY_CHAIN_ID,
    undefined,
);

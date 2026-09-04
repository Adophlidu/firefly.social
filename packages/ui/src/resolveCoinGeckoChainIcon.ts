import { CHAIN_ICON_BASE_URL } from '@dimensiondev/constants/static';
import { createLookupTableResolver } from '@dimensiondev/utils/createLookupTableResolver';

// https://docs.coingecko.com/reference/networks-list
export const resolveCoinGeckoChainIcon = createLookupTableResolver<string, string | undefined>(
    {
        'arbitrum-nova': `${CHAIN_ICON_BASE_URL}/arbitrum.png`,
        'binance-smart-chain': `${CHAIN_ICON_BASE_URL}/binance.png`,
        'polygon-pos': `${CHAIN_ICON_BASE_URL}/polygon.png`,
        avalanche: `${CHAIN_ICON_BASE_URL}/avalanche.png`,
        base: `${CHAIN_ICON_BASE_URL}/base.png`,
        ethereum: `${CHAIN_ICON_BASE_URL}/ethereum.png`,
        fantom: `${CHAIN_ICON_BASE_URL}/fantom.png`,
        fuse: `${CHAIN_ICON_BASE_URL}/fuse.png`,
        moonbeam: `${CHAIN_ICON_BASE_URL}/moonbeam.png`,
        scroll: `${CHAIN_ICON_BASE_URL}/scroll.png`,
        xdai: `${CHAIN_ICON_BASE_URL}/xdai.png`,
        zksync: `${CHAIN_ICON_BASE_URL}/zksync.png`,
        'the-open-network': `${CHAIN_ICON_BASE_URL}/ton.png`,
        sui: `${CHAIN_ICON_BASE_URL}/sui.png`,
    },
    undefined,
);

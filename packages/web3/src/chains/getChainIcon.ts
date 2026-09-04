import { CHAIN_ICON_BASE_URL } from '@dimensiondev/constants/static';
import {
    arbitrum,
    aurora,
    avalanche,
    base,
    blast,
    bsc,
    celo,
    confluxESpace,
    fantom,
    gnosis,
    lens,
    linea,
    mainnet,
    mantle,
    metis,
    optimism,
    plasma,
    polygon,
    scroll,
    xLayer,
    zkSync,
    zora,
} from 'viem/chains';

import { robinhood } from '#/chains/robinhood.js';
import { solana, SOLANA_BACKEND_CHAIN_ID, solanaDevnet, solanaTestnet } from '#/chains/sol.js';

export const CHAIN_ICON_MAP: Readonly<Record<number, string>> = {
    [mainnet.id]: `${CHAIN_ICON_BASE_URL}/ethereum.png`,
    [bsc.id]: `${CHAIN_ICON_BASE_URL}/binance.png`,
    [base.id]: `${CHAIN_ICON_BASE_URL}/base.png`,
    [polygon.id]: `${CHAIN_ICON_BASE_URL}/polygon.png`,
    [arbitrum.id]: `${CHAIN_ICON_BASE_URL}/arbitrum.png`,
    [gnosis.id]: `${CHAIN_ICON_BASE_URL}/xdai.png`,
    [scroll.id]: `${CHAIN_ICON_BASE_URL}/scroll.png`,
    [avalanche.id]: `${CHAIN_ICON_BASE_URL}/avalanche.png`,
    [aurora.id]: `${CHAIN_ICON_BASE_URL}/aurora.png`,
    [confluxESpace.id]: `${CHAIN_ICON_BASE_URL}/conflux.png`,
    [fantom.id]: `${CHAIN_ICON_BASE_URL}/fantom.png`,
    [xLayer.id]: `${CHAIN_ICON_BASE_URL}/xlayer.png`,
    [metis.id]: `${CHAIN_ICON_BASE_URL}/metis.png`,
    [zora.id]: `${CHAIN_ICON_BASE_URL}/zora.png`,
    [celo.id]: `${CHAIN_ICON_BASE_URL}/celo.png`,
    [zkSync.id]: `${CHAIN_ICON_BASE_URL}/zksync.png`,
    [linea.id]: `${CHAIN_ICON_BASE_URL}/linea.png`,
    [plasma.id]: `${CHAIN_ICON_BASE_URL}/plasma.png`,
    [blast.id]: `${CHAIN_ICON_BASE_URL}/blast.png`,
    [optimism.id]: `${CHAIN_ICON_BASE_URL}/optimism.png`,
    [lens.id]: `${CHAIN_ICON_BASE_URL}/gho.png`,
    [mantle.id]: `${CHAIN_ICON_BASE_URL}/mantle.jpg`,
    [solana.id]: `${CHAIN_ICON_BASE_URL}/solana.png`,
    [SOLANA_BACKEND_CHAIN_ID]: `${CHAIN_ICON_BASE_URL}/solana.png`,
    [solanaDevnet.id]: `${CHAIN_ICON_BASE_URL}/solana.png`,
    [solanaTestnet.id]: `${CHAIN_ICON_BASE_URL}/solana.png`,
    [robinhood.id]: `${CHAIN_ICON_BASE_URL}/robinhood.png`,
};

export function getChainIcon(chainId: number | undefined) {
    if (typeof chainId !== 'number') return undefined;
    return CHAIN_ICON_MAP[chainId] ?? CHAIN_ICON_MAP[mainnet.id];
}

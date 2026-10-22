import { CHAIN_ICON_BASE_URL } from '@dimensiondev/constants/static';
import type { NetworkType } from '@dimensiondev/enums';
import { getSquareChainIcon, SquareChainIcon } from '@dimensiondev/ui/SquareChainIcon';
import { cn } from '@dimensiondev/utils/cn';
import { isSameSolanaChainId } from '@dimensiondev/web3/chains/isSameSolanaChainId';
import { solana } from '@dimensiondev/web3/chains/sol';
import { type HTMLProps, memo } from 'react';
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
    linea,
    mainnet,
    metis,
    optimism,
    plasma,
    polygon,
    robinhood,
    scroll,
    xLayer,
    zkSync,
    zora,
} from 'viem/chains';

import { Image } from '#/components/Image.js';
import { useIsDarkMode } from '#/hooks/useIsDarkMode.js';

const ICONS = [
    { icon: `${CHAIN_ICON_BASE_URL}/ethereum.png`, chainId: mainnet.id },
    { icon: `${CHAIN_ICON_BASE_URL}/binance.png`, chainId: bsc.id },
    { icon: `${CHAIN_ICON_BASE_URL}/base.png`, chainId: base.id },
    { icon: `${CHAIN_ICON_BASE_URL}/polygon.png`, chainId: polygon.id },
    { icon: `${CHAIN_ICON_BASE_URL}/arbitrum.png`, chainId: arbitrum.id },
    { icon: `${CHAIN_ICON_BASE_URL}/xdai.png`, chainId: gnosis.id },
    { icon: `${CHAIN_ICON_BASE_URL}/scroll.png`, chainId: scroll.id },
    { icon: `${CHAIN_ICON_BASE_URL}/avalanche.png`, chainId: avalanche.id },
    { icon: `${CHAIN_ICON_BASE_URL}/aurora.png`, chainId: aurora.id },
    { icon: `${CHAIN_ICON_BASE_URL}/conflux.png`, chainId: confluxESpace.id },
    { icon: `${CHAIN_ICON_BASE_URL}/fantom.png`, chainId: fantom.id },
    { icon: `${CHAIN_ICON_BASE_URL}/optimism.png`, chainId: optimism.id },
    { icon: `${CHAIN_ICON_BASE_URL}/metis.png`, chainId: metis.id },
    { icon: `${CHAIN_ICON_BASE_URL}/xlayer.png`, chainId: xLayer.id },
    { icon: `${CHAIN_ICON_BASE_URL}/zora.png`, chainId: zora.id },
    { icon: `${CHAIN_ICON_BASE_URL}/celo.png`, chainId: celo.id },
    { icon: `${CHAIN_ICON_BASE_URL}/zksync.png`, chainId: zkSync.id },
    { icon: `${CHAIN_ICON_BASE_URL}/linea.png`, chainId: linea.id },
    { icon: `${CHAIN_ICON_BASE_URL}/plasma.png`, chainId: plasma.id },
    { icon: `${CHAIN_ICON_BASE_URL}/solana.png`, chainId: solana.id },
    { icon: `${CHAIN_ICON_BASE_URL}/blast.png`, chainId: blast.id },
    { icon: `${CHAIN_ICON_BASE_URL}/robinhood.png`, chainId: robinhood.id },
];

interface ChainIconProps extends HTMLProps<HTMLImageElement> {
    networkType?: NetworkType;
    chainId: number | undefined;
    icon?: string;
    size?: number;
}

export const ChainIcon = memo(function ChainIcon({ chainId, icon, size = 22, className }: ChainIconProps) {
    const isDarkMode = useIsDarkMode();

    // The squircle tile wins over a caller-supplied logo URL so dropdowns that
    // pass chain.logoUrl follow the same icon language; the URL is only the
    // fallback for chains the set does not cover.
    if (getSquareChainIcon(chainId)) {
        return <SquareChainIcon chainId={chainId} isDark={isDarkMode} size={size} className={className} />;
    }

    const src = icon || ICONS.find((i) => isSameSolanaChainId(i.chainId, chainId))?.icon;

    if (!src) return null;

    return (
        <Image
            key={chainId}
            unoptimized
            src={src}
            width={size}
            height={size}
            style={{
                width: `${size}px`,
                height: `${size}px`,
            }}
            alt={`Blockchain: ${chainId}`}
            className={cn(`shrink-0 rounded-full`, className)}
        />
    );
});

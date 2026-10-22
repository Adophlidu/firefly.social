import ArbitrumDarkIcon from '@dimensiondev/assets/chains/arbitrum.dark.svg';
import ArbitrumLightIcon from '@dimensiondev/assets/chains/arbitrum.light.svg';
import AuroraDarkIcon from '@dimensiondev/assets/chains/aurora.dark.svg';
import AuroraLightIcon from '@dimensiondev/assets/chains/aurora.light.svg';
import AvalancheDarkIcon from '@dimensiondev/assets/chains/avalanche.dark.svg';
import AvalancheLightIcon from '@dimensiondev/assets/chains/avalanche.light.svg';
import BaseDarkIcon from '@dimensiondev/assets/chains/base.dark.svg';
import BaseLightIcon from '@dimensiondev/assets/chains/base.light.svg';
import BinanceDarkIcon from '@dimensiondev/assets/chains/binance.dark.svg';
import BinanceLightIcon from '@dimensiondev/assets/chains/binance.light.svg';
import BlastDarkIcon from '@dimensiondev/assets/chains/blast.dark.svg';
import BlastLightIcon from '@dimensiondev/assets/chains/blast.light.svg';
import CeloDarkIcon from '@dimensiondev/assets/chains/celo.dark.svg';
import CeloLightIcon from '@dimensiondev/assets/chains/celo.light.svg';
import ConfluxDarkIcon from '@dimensiondev/assets/chains/conflux.dark.svg';
import ConfluxLightIcon from '@dimensiondev/assets/chains/conflux.light.svg';
import EthereumDarkIcon from '@dimensiondev/assets/chains/ethereum.dark.svg';
import EthereumLightIcon from '@dimensiondev/assets/chains/ethereum.light.svg';
import FantomDarkIcon from '@dimensiondev/assets/chains/fantom.dark.svg';
import FantomLightIcon from '@dimensiondev/assets/chains/fantom.light.svg';
import LineaDarkIcon from '@dimensiondev/assets/chains/linea.dark.svg';
import LineaLightIcon from '@dimensiondev/assets/chains/linea.light.svg';
import MetisDarkIcon from '@dimensiondev/assets/chains/metis.dark.svg';
import MetisLightIcon from '@dimensiondev/assets/chains/metis.light.svg';
import OptimismDarkIcon from '@dimensiondev/assets/chains/optimism.dark.svg';
import OptimismLightIcon from '@dimensiondev/assets/chains/optimism.light.svg';
import PolygonDarkIcon from '@dimensiondev/assets/chains/polygon.dark.svg';
import PolygonLightIcon from '@dimensiondev/assets/chains/polygon.light.svg';
import ScrollDarkIcon from '@dimensiondev/assets/chains/scroll.dark.svg';
import ScrollLightIcon from '@dimensiondev/assets/chains/scroll.light.svg';
import SolanaDarkIcon from '@dimensiondev/assets/chains/solana.dark.svg';
import SolanaLightIcon from '@dimensiondev/assets/chains/solana.light.svg';
import XLayerDarkIcon from '@dimensiondev/assets/chains/xlayer.dark.svg';
import XLayerLightIcon from '@dimensiondev/assets/chains/xlayer.light.svg';
import ZkSyncDarkIcon from '@dimensiondev/assets/chains/zksync.dark.svg';
import ZkSyncLightIcon from '@dimensiondev/assets/chains/zksync.light.svg';
import ZoraDarkIcon from '@dimensiondev/assets/chains/zora.dark.svg';
import ZoraLightIcon from '@dimensiondev/assets/chains/zora.light.svg';
import { CHAIN_ICON_BASE_URL } from '@dimensiondev/constants/static';
import type { NetworkType } from '@dimensiondev/enums';
import { cn } from '@dimensiondev/utils/cn';
import { isSameSolanaChainId } from '@dimensiondev/web3/chains/isSameSolanaChainId';
import { solana, SOLANA_BACKEND_CHAIN_ID } from '@dimensiondev/web3/chains/sol';
import { type ComponentType, type HTMLProps, memo, type SVGAttributes } from 'react';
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

type SquareGlyph = ComponentType<SVGAttributes<SVGElement>>;
interface SquareChainIcon {
    light: SquareGlyph;
    dark: SquareGlyph;
}

// Squircle chain tiles from the Foundations `_Chains_Networks` set (FW-8324):
// light = brand tile + white glyph, dark = dark tile + brand glyph. Chains the
// set does not cover (gnosis, plasma, robinhood) fall back to the round icons.
const SOLANA_SQUARE: SquareChainIcon = { light: SolanaLightIcon, dark: SolanaDarkIcon };
const SQUARE_ICONS: Record<number, SquareChainIcon> = {
    [mainnet.id]: { light: EthereumLightIcon, dark: EthereumDarkIcon },
    [bsc.id]: { light: BinanceLightIcon, dark: BinanceDarkIcon },
    [base.id]: { light: BaseLightIcon, dark: BaseDarkIcon },
    [polygon.id]: { light: PolygonLightIcon, dark: PolygonDarkIcon },
    [arbitrum.id]: { light: ArbitrumLightIcon, dark: ArbitrumDarkIcon },
    [scroll.id]: { light: ScrollLightIcon, dark: ScrollDarkIcon },
    [avalanche.id]: { light: AvalancheLightIcon, dark: AvalancheDarkIcon },
    [aurora.id]: { light: AuroraLightIcon, dark: AuroraDarkIcon },
    [confluxESpace.id]: { light: ConfluxLightIcon, dark: ConfluxDarkIcon },
    [fantom.id]: { light: FantomLightIcon, dark: FantomDarkIcon },
    [optimism.id]: { light: OptimismLightIcon, dark: OptimismDarkIcon },
    [metis.id]: { light: MetisLightIcon, dark: MetisDarkIcon },
    [xLayer.id]: { light: XLayerLightIcon, dark: XLayerDarkIcon },
    [zora.id]: { light: ZoraLightIcon, dark: ZoraDarkIcon },
    [celo.id]: { light: CeloLightIcon, dark: CeloDarkIcon },
    [zkSync.id]: { light: ZkSyncLightIcon, dark: ZkSyncDarkIcon },
    [linea.id]: { light: LineaLightIcon, dark: LineaDarkIcon },
    [blast.id]: { light: BlastLightIcon, dark: BlastDarkIcon },
    // Backend data addresses Solana mainnet as 501 as well as viem's 101.
    [solana.id]: SOLANA_SQUARE,
    [SOLANA_BACKEND_CHAIN_ID]: SOLANA_SQUARE,
};

export function getSquareChainIcon(chainId: number | undefined): SquareChainIcon | undefined {
    return chainId === undefined ? undefined : SQUARE_ICONS[chainId];
}

interface ChainIconProps extends HTMLProps<HTMLImageElement> {
    networkType?: NetworkType;
    chainId: number | undefined;
    icon?: string;
    size?: number;
}

export const ChainIcon = memo(function ChainIcon({ chainId, icon, size = 22, className }: ChainIconProps) {
    const isDarkMode = useIsDarkMode();

    // The squircle asset wins over a caller-supplied logo URL so dropdowns that
    // pass chain.logoUrl follow the same icon language; the URL is only the
    // fallback for chains the set does not cover.
    const square = getSquareChainIcon(chainId);
    if (square) {
        const Glyph = isDarkMode ? square.dark : square.light;
        return (
            <Glyph
                key={chainId}
                role="img"
                aria-label={`Blockchain: ${chainId}`}
                width={size}
                height={size}
                style={{ width: `${size}px`, height: `${size}px` }}
                className={cn('shrink-0', className)}
            />
        );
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

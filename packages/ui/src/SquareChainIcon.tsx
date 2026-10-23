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
import EthereumIcon from '@dimensiondev/assets/chains/ethereum.svg';
import FantomDarkIcon from '@dimensiondev/assets/chains/fantom.dark.svg';
import FantomLightIcon from '@dimensiondev/assets/chains/fantom.light.svg';
import LineaDarkIcon from '@dimensiondev/assets/chains/linea.dark.svg';
import LineaLightIcon from '@dimensiondev/assets/chains/linea.light.svg';
import MetisDarkIcon from '@dimensiondev/assets/chains/metis.dark.svg';
import MetisLightIcon from '@dimensiondev/assets/chains/metis.light.svg';
import OptimismDarkIcon from '@dimensiondev/assets/chains/optimism.dark.svg';
import OptimismLightIcon from '@dimensiondev/assets/chains/optimism.light.svg';
import PolygonIcon from '@dimensiondev/assets/chains/polygon.svg';
import RobinhoodIcon from '@dimensiondev/assets/chains/robinhood.svg';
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
import { cn } from '@dimensiondev/utils/cn';
import { solana, SOLANA_BACKEND_CHAIN_ID } from '@dimensiondev/web3/chains/sol';
import type { ComponentType, SVGProps } from 'react';

type Tile = ComponentType<SVGProps<SVGSVGElement>>;

export interface SquareChainIconPair {
    light: Tile;
    dark: Tile;
}

// Squircle chain tiles from the Foundations `_Chains_Networks` set (FW-8324):
// light = brand tile + white glyph, dark = dark tile + brand glyph. Keyed by
// chain id; chains the set does not cover (gnosis, plasma, ...) have no
// entry, and callers fall back to the round ChainIcon. The robinhood tile is
// derived from the round brand mark (black feather on #CCFF00), one tile for
// both themes.
const SOLANA_SQUARE: SquareChainIconPair = { light: SolanaLightIcon, dark: SolanaDarkIcon };
const SQUARE_CHAIN_ICONS: Readonly<Record<number, SquareChainIconPair>> = {
    1: { light: EthereumIcon, dark: EthereumIcon }, // mainnet
    56: { light: BinanceLightIcon, dark: BinanceDarkIcon }, // bsc
    8453: { light: BaseLightIcon, dark: BaseDarkIcon }, // base
    137: { light: PolygonIcon, dark: PolygonIcon }, // polygon
    4663: { light: RobinhoodIcon, dark: RobinhoodIcon }, // robinhood
    42161: { light: ArbitrumLightIcon, dark: ArbitrumDarkIcon }, // arbitrum
    534352: { light: ScrollLightIcon, dark: ScrollDarkIcon }, // scroll
    43114: { light: AvalancheLightIcon, dark: AvalancheDarkIcon }, // avalanche
    1313161554: { light: AuroraLightIcon, dark: AuroraDarkIcon }, // aurora
    1030: { light: ConfluxLightIcon, dark: ConfluxDarkIcon }, // confluxESpace
    250: { light: FantomLightIcon, dark: FantomDarkIcon }, // fantom
    10: { light: OptimismLightIcon, dark: OptimismDarkIcon }, // optimism
    1088: { light: MetisLightIcon, dark: MetisDarkIcon }, // metis
    196: { light: XLayerLightIcon, dark: XLayerDarkIcon }, // xLayer
    7777777: { light: ZoraLightIcon, dark: ZoraDarkIcon }, // zora
    42220: { light: CeloLightIcon, dark: CeloDarkIcon }, // celo
    324: { light: ZkSyncLightIcon, dark: ZkSyncDarkIcon }, // zkSync
    59144: { light: LineaLightIcon, dark: LineaDarkIcon }, // linea
    81457: { light: BlastLightIcon, dark: BlastDarkIcon }, // blast
    // Backend data addresses Solana mainnet as 501 as well as 101.
    [solana.id]: SOLANA_SQUARE,
    [SOLANA_BACKEND_CHAIN_ID]: SOLANA_SQUARE,
};

/** The light/dark tile pair for a chain, or undefined when the set has no squircle for it. */
export function getSquareChainIcon(chainId: number | undefined): SquareChainIconPair | undefined {
    return chainId === undefined ? undefined : SQUARE_CHAIN_ICONS[chainId];
}

export interface SquareChainIconProps extends SVGProps<SVGSVGElement> {
    chainId: number | undefined;
    /** Picks the dark tile; apps pass their own dark-mode hook result, like XIcon and ProfileSourceIcon. */
    isDark?: boolean;
    size?: number;
}

/** The squircle chain tile. Renders nothing for chains without one — check getSquareChainIcon() to fall back. */
export function SquareChainIcon({
    chainId,
    isDark = false,
    size = 22,
    className,
    style,
    ...svgProps
}: SquareChainIconProps) {
    const pair = getSquareChainIcon(chainId);
    if (!pair) return null;

    const Glyph = isDark ? pair.dark : pair.light;
    return (
        <Glyph
            key={chainId}
            role="img"
            aria-label={`Blockchain: ${chainId}`}
            width={size}
            height={size}
            style={{ width: `${size}px`, height: `${size}px`, ...style }}
            className={cn('shrink-0', className)}
            {...svgProps}
        />
    );
}

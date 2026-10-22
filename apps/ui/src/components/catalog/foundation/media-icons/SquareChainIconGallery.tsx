import ArbitrumDark from '@dimensiondev/assets/chains/arbitrum.dark.svg';
import ArbitrumLight from '@dimensiondev/assets/chains/arbitrum.light.svg';
import AuroraDark from '@dimensiondev/assets/chains/aurora.dark.svg';
import AuroraLight from '@dimensiondev/assets/chains/aurora.light.svg';
import AvalancheDark from '@dimensiondev/assets/chains/avalanche.dark.svg';
import AvalancheLight from '@dimensiondev/assets/chains/avalanche.light.svg';
import BaseDark from '@dimensiondev/assets/chains/base.dark.svg';
import BaseLight from '@dimensiondev/assets/chains/base.light.svg';
import BinanceDark from '@dimensiondev/assets/chains/binance.dark.svg';
import BinanceLight from '@dimensiondev/assets/chains/binance.light.svg';
import BlastDark from '@dimensiondev/assets/chains/blast.dark.svg';
import BlastLight from '@dimensiondev/assets/chains/blast.light.svg';
import CeloDark from '@dimensiondev/assets/chains/celo.dark.svg';
import CeloLight from '@dimensiondev/assets/chains/celo.light.svg';
import ConfluxDark from '@dimensiondev/assets/chains/conflux.dark.svg';
import ConfluxLight from '@dimensiondev/assets/chains/conflux.light.svg';
import EthereumDark from '@dimensiondev/assets/chains/ethereum.dark.svg';
import EthereumLight from '@dimensiondev/assets/chains/ethereum.light.svg';
import FantomDark from '@dimensiondev/assets/chains/fantom.dark.svg';
import FantomLight from '@dimensiondev/assets/chains/fantom.light.svg';
import LineaDark from '@dimensiondev/assets/chains/linea.dark.svg';
import LineaLight from '@dimensiondev/assets/chains/linea.light.svg';
import MetisDark from '@dimensiondev/assets/chains/metis.dark.svg';
import MetisLight from '@dimensiondev/assets/chains/metis.light.svg';
import OptimismDark from '@dimensiondev/assets/chains/optimism.dark.svg';
import OptimismLight from '@dimensiondev/assets/chains/optimism.light.svg';
import PolygonDark from '@dimensiondev/assets/chains/polygon.dark.svg';
import PolygonLight from '@dimensiondev/assets/chains/polygon.light.svg';
import ScrollDark from '@dimensiondev/assets/chains/scroll.dark.svg';
import ScrollLight from '@dimensiondev/assets/chains/scroll.light.svg';
import SolanaDark from '@dimensiondev/assets/chains/solana.dark.svg';
import SolanaLight from '@dimensiondev/assets/chains/solana.light.svg';
import XLayerDark from '@dimensiondev/assets/chains/xlayer.dark.svg';
import XLayerLight from '@dimensiondev/assets/chains/xlayer.light.svg';
import ZkSyncDark from '@dimensiondev/assets/chains/zksync.dark.svg';
import ZkSyncLight from '@dimensiondev/assets/chains/zksync.light.svg';
import ZoraDark from '@dimensiondev/assets/chains/zora.dark.svg';
import ZoraLight from '@dimensiondev/assets/chains/zora.light.svg';
import type { FunctionComponent, SVGAttributes } from 'react';

import { Swatch } from '#/components/catalog/shared/Swatch.js';
import { SwatchGrid } from '#/components/catalog/shared/SwatchGrid.js';

type Tile = FunctionComponent<SVGAttributes<SVGElement>>;

// Same 19 chains apps/wallet's ChainIcon resolves a squircle for (FW-8324).
const SQUARE_CHAIN_ICONS: ReadonlyArray<{ label: string; light: Tile; dark: Tile }> = [
    { label: 'Ethereum', light: EthereumLight, dark: EthereumDark },
    { label: 'BSC', light: BinanceLight, dark: BinanceDark },
    { label: 'Base', light: BaseLight, dark: BaseDark },
    { label: 'Polygon', light: PolygonLight, dark: PolygonDark },
    { label: 'Arbitrum', light: ArbitrumLight, dark: ArbitrumDark },
    { label: 'Optimism', light: OptimismLight, dark: OptimismDark },
    { label: 'Avalanche', light: AvalancheLight, dark: AvalancheDark },
    { label: 'Scroll', light: ScrollLight, dark: ScrollDark },
    { label: 'Linea', light: LineaLight, dark: LineaDark },
    { label: 'Blast', light: BlastLight, dark: BlastDark },
    { label: 'zkSync', light: ZkSyncLight, dark: ZkSyncDark },
    { label: 'Zora', light: ZoraLight, dark: ZoraDark },
    { label: 'Celo', light: CeloLight, dark: CeloDark },
    { label: 'Fantom', light: FantomLight, dark: FantomDark },
    { label: 'Aurora', light: AuroraLight, dark: AuroraDark },
    { label: 'Metis', light: MetisLight, dark: MetisDark },
    { label: 'X Layer', light: XLayerLight, dark: XLayerDark },
    { label: 'Conflux', light: ConfluxLight, dark: ConfluxDark },
    { label: 'Solana', light: SolanaLight, dark: SolanaDark },
];

/** Each chain's light tile next to its dark tile, so both variants are visible in either theme. */
export function SquareChainIconGallery() {
    return (
        <SwatchGrid>
            {SQUARE_CHAIN_ICONS.map(({ label, light: Light, dark: Dark }) => (
                <Swatch key={label} label={label}>
                    <span className="flex items-center gap-2">
                        <Light role="img" aria-label={`${label} · light`} width={24} height={24} />
                        <Dark role="img" aria-label={`${label} · dark`} width={24} height={24} />
                    </span>
                </Swatch>
            ))}
        </SwatchGrid>
    );
}

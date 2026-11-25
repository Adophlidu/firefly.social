'use client';

import HyperliquidIcon from '@dimensiondev/assets/brands/hyperliquid.svg';
import FootballIcon from '@dimensiondev/assets/football.svg';
import { PredictionPlatform, Source } from '@dimensiondev/enums';
import { BanknoteIcon } from '@dimensiondev/icons/BanknoteIcon';
import { BookOpenIcon } from '@dimensiondev/icons/BookOpenIcon';
import { BrainIcon } from '@dimensiondev/icons/BrainIcon';
import { CandlestickIcon } from '@dimensiondev/icons/CandlestickIcon';
import { CashInIcon } from '@dimensiondev/icons/CashInIcon';
import { ChartBarIcon } from '@dimensiondev/icons/ChartBarIcon';
import { ChartLineIcon } from '@dimensiondev/icons/ChartLineIcon';
import { CodeIcon } from '@dimensiondev/icons/CodeIcon';
import type { IconComponent } from '@dimensiondev/icons/createIcon';
import { CubeIcon } from '@dimensiondev/icons/CubeIcon';
import { DocumentTextIcon } from '@dimensiondev/icons/DocumentTextIcon';
import { DollarCircleIcon } from '@dimensiondev/icons/DollarCircleIcon';
import { FlagIcon } from '@dimensiondev/icons/FlagIcon';
import { GlobeIcon } from '@dimensiondev/icons/GlobeIcon';
import { LayersIcon } from '@dimensiondev/icons/LayersIcon';
import { LightbulbIcon } from '@dimensiondev/icons/LightbulbIcon';
import { LockIcon } from '@dimensiondev/icons/LockIcon';
import { OrderBookIcon } from '@dimensiondev/icons/OrderBookIcon';
import { PerpetualsIcon } from '@dimensiondev/icons/PerpetualsIcon';
import { PredictionsIcon } from '@dimensiondev/icons/PredictionsIcon';
import { ScaleIcon } from '@dimensiondev/icons/ScaleIcon';
import { ScanIcon } from '@dimensiondev/icons/ScanIcon';
import { SirenIcon } from '@dimensiondev/icons/SirenIcon';
import { SwapIcon } from '@dimensiondev/icons/SwapIcon';
import { TokenIcon } from '@dimensiondev/icons/TokenIcon';
import { TrendingUpIcon } from '@dimensiondev/icons/TrendingUpIcon';
import { TrophyIcon } from '@dimensiondev/icons/TrophyIcon';
import { UsersIcon } from '@dimensiondev/icons/UsersIcon';
import { WalletIcon } from '@dimensiondev/icons/WalletIcon';
import { PredictionPlatformIcon } from '@dimensiondev/ui/PredictionPlatformIcon';
import { SocialSourceIcon } from '@dimensiondev/ui/SocialSourceIcon';
import { SquareChainIcon } from '@dimensiondev/ui/SquareChainIcon';
import { XIcon } from '@dimensiondev/ui/XIcon';
import { memo, type ReactNode } from 'react';

import { useIsDarkMode } from '#/hooks/useIsDarkMode.js';
import {
    isStarterPromptBrand,
    STARTER_PROMPT_CHAIN_IDS,
    type StarterPromptBrand,
    type StarterPromptGlyph,
} from '#/lib/starterPromptIcons.js';

const GLYPHS = {
    market: CandlestickIcon,
    token: TokenIcon,
    wallet: WalletIcon,
    prediction: PredictionsIcon,
    trader: TrophyIcon,
    social: UsersIcon,
    news: DocumentTextIcon,
    build: CodeIcon,
    defi: LayersIcon,
    chain: GlobeIcon,
    stablecoin: DollarCircleIcon,
    yield: TrendingUpIcon,
    volume: ChartBarIcon,
    security: SirenIcon,
    project: CubeIcon,
    investor: BanknoteIcon,
    perps: PerpetualsIcon,
    transaction: ScanIcon,
    siren: SirenIcon,
    trending: TrendingUpIcon,
    chart: ChartLineIcon,
    cash: CashInIcon,
    swap: SwapIcon,
    'order-book': OrderBookIcon,
    scale: ScaleIcon,
    brain: BrainIcon,
    book: BookOpenIcon,
    flag: FlagIcon,
    lock: LockIcon,
} as const satisfies Record<StarterPromptGlyph, IconComponent>;

function BrandMark({ icon, isDark }: { icon: StarterPromptBrand; isDark: boolean }) {
    switch (icon) {
        case 'polymarket':
            return <PredictionPlatformIcon platform={PredictionPlatform.Polymarket} size={16} />;
        case 'opinion':
            return <PredictionPlatformIcon platform={PredictionPlatform.Opinion} size={16} />;
        case 'farcaster':
            return <SocialSourceIcon source={Source.Farcaster} size={16} />;
        case 'x':
            return <XIcon isDark={isDark} width={16} height={16} />;
        case 'hyperliquid':
            return <HyperliquidIcon width={16} height={16} />;
        case 'football':
            return <FootballIcon width={16} height={16} />;
    }
}

function chainIdFor(icon: string): number | undefined {
    if (!Object.hasOwn(STARTER_PROMPT_CHAIN_IDS, icon)) return undefined;
    return STARTER_PROMPT_CHAIN_IDS[icon as keyof typeof STARTER_PROMPT_CHAIN_IDS];
}

interface StarterPromptIconProps {
    icon: string;
}

/** The mark for one starter prompt. Unknown keys fall back to a lightbulb. */
export const StarterPromptIcon = memo(function StarterPromptIcon({ icon }: StarterPromptIconProps) {
    const isDark = useIsDarkMode();
    const chainId = chainIdFor(icon);
    let mark: ReactNode;
    if (chainId !== undefined) {
        mark = <SquareChainIcon chainId={chainId} size={16} isDark={isDark} aria-hidden role="presentation" />;
    } else if (isStarterPromptBrand(icon)) {
        mark = <BrandMark icon={icon} isDark={isDark} />;
    } else {
        const Glyph = Object.hasOwn(GLYPHS, icon) ? GLYPHS[icon as keyof typeof GLYPHS] : LightbulbIcon;
        mark = <Glyph className="size-4" />;
    }

    return (
        <span aria-hidden className="inline-flex size-4 shrink-0 items-center justify-center text-main">
            {mark}
        </span>
    );
});

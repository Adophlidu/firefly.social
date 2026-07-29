'use client';

import { KlineChart, type KlineDrawingsToolbarConfig, type KlineToolbarConfig } from '@dimensiondev/kline-core/react';
import { createHyperliquidDataFeed } from '@dimensiondev/kline-hyperliquid';
import { usePerpsClient } from '@dimensiondev/perps-react';
import { classNames } from '@dimensiondev/utils';
import { t } from '@lingui/core/macro';
import { memo, useMemo } from 'react';

import { LoadingIcon } from '@/components/LoadingIcon.js';
import { FIREFLY_DARK_KLINE_THEME, FIREFLY_LIGHT_KLINE_THEME } from '@/components/Perps/perpsKlineTheme.js';
import styles from '@/components/Perps/PerpsResponsive.module.css';
import { useIsDarkMode } from '@/hooks/useIsDarkMode.js';

interface Props {
    coin: string;
    displayCoin?: string;
}

const ToolbarConfig: KlineToolbarConfig = {
    density: 'compact',
    left: [
        { type: 'interval', presentation: 'inline' },
        { type: 'range', presentation: 'dropdown' },
        { type: 'chartType', presentation: 'dropdown' },
        { type: 'priceScale', presentation: 'dropdown' },
        { type: 'indicators', presentation: 'dropdown' },
    ],
    right: [{ type: 'screenshot' }, { type: 'fullscreen' }],
};
const DrawingsToolbarConfig: KlineDrawingsToolbarConfig = {
    density: 'compact',
    top: [
        { type: 'cursor' },
        { type: 'toolGroup', tools: ['trend', 'extended', 'horizontal', 'vertical', 'ray'] },
        { type: 'toolGroup', tools: ['rect', 'fib'] },
        { type: 'toolGroup', tools: ['long', 'short'] },
        { type: 'toolGroup', tools: ['text', 'callout', 'pricelabel'] },
        { type: 'separator' },
        { type: 'magnet' },
        { type: 'undo' },
        { type: 'redo' },
        { type: 'delete' },
    ],
};

export const PerpsChart = memo(function PerpsChart({ coin, displayCoin = coin }: Props) {
    const client = usePerpsClient();
    const isDarkMode = useIsDarkMode();
    const datafeed = useMemo(() => createHyperliquidDataFeed(client), [client]);
    const theme = isDarkMode ? FIREFLY_DARK_KLINE_THEME : FIREFLY_LIGHT_KLINE_THEME;

    return (
        <section
            data-testid="perps-chart"
            aria-label={t`${displayCoin} price chart`}
            className={classNames(
                styles.chart,
                'min-w-0 overflow-hidden border-b border-r border-line bg-primaryBottom text-main',
            )}
        >
            <KlineChart
                datafeed={datafeed}
                symbol={coin}
                interval="15m"
                theme={theme}
                toolbar={ToolbarConfig}
                drawingsToolbar={DrawingsToolbarConfig}
                persistDrawings
                loadingFallback={<LoadingIcon size={24} />}
            />
        </section>
    );
});

import { AdjustmentsIcon } from '@dimensiondev/icons/AdjustmentsIcon';
import { cn } from '@dimensiondev/utils/cn';
import { memo, useCallback } from 'react';

import { FilterPopover } from '#/components/FilterPopover.js';
import { MarketsSelectionPanel } from '#/components/Prediction/PredictionMarketsPriceLineChart/MarketsSelectionPanel.js';
import type { BetsMarketWithSettings } from '#/types/prediction.js';

interface MarketSettingsProps {
    markets: BetsMarketWithSettings[];
    onMarketsChange: (markets: BetsMarketWithSettings[]) => void;
    eventSlug?: string;
}

export const MarketSettings = memo<MarketSettingsProps>(function MarketSettings({
    markets,
    onMarketsChange,
    eventSlug,
}) {
    const toggleMarketSelection = useCallback(
        (marketId: string, selected: boolean) => {
            onMarketsChange(
                markets.map((m) => ({
                    ...m,
                    selected: m.id === marketId ? selected : m.selected,
                })),
            );
        },
        [markets, onMarketsChange],
    );

    return (
        <FilterPopover
            panelChrome={false}
            panelProps={{
                portal: false,
                anchor: 'bottom end',
                style: { height: 48 * markets.length + 32 + 22 },
            }}
            buttonProps={({ open }) => ({
                className: cn('-mt-1 flex size-6 items-center justify-center rounded hover:bg-bg', open ? 'bg-bg' : ''),
            })}
            button={<AdjustmentsIcon width={16} height={16} />}
            panelClassName="no-scrollbar absolute bottom-full right-0 z-30 w-[400px] !max-w-[80vw] translate-y-3 space-y-3 rounded-lg bg-lightBottom p-4 text-medium shadow-popover [--anchor-max-height:266px] dark:border dark:border-line dark:bg-darkBottom dark:shadow-none"
        >
            <MarketsSelectionPanel
                markets={markets}
                toggleMarketSelection={toggleMarketSelection}
                eventSlug={eventSlug}
            />
        </FilterPopover>
    );
});

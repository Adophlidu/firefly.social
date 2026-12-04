'use client';

import { ChevronDownIcon } from '@dimensiondev/icons/ChevronDownIcon';
import { CircleCheckboxIcon } from '@dimensiondev/ui/CircleCheckboxIcon';
import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { cn } from '@dimensiondev/utils/cn';
import { Trans } from '@lingui/react/macro';
import { memo } from 'react';

import { FilterPopover } from '#/components/FilterPopover.js';
import { useLocalizedSportsTeamName } from '#/hooks/prediction/useLocalizedSportsTeamName.js';
import { capturePolymarketEventTopHolderChangeMarketClick } from '#/providers/telemetry/capturePolymarketEvent.js';
import type { BetsMarketDataForUI } from '#/types/prediction.js';

interface PredictionMarketFilterProps {
    markets: BetsMarketDataForUI[];
    marketId: string;
    onSelect: (marketId: string) => void;
    eventSlug?: string;
    eventTitle?: string;
}

export const PredictionMarketFilter = memo<PredictionMarketFilterProps>(function PredictionMarketFilter({
    markets,
    marketId,
    onSelect,
    eventSlug,
    eventTitle,
}) {
    const resolveTeamName = useLocalizedSportsTeamName();
    const market = markets.find((m) => m.id === marketId);

    return (
        <FilterPopover
            className="px-4 pt-4"
            panelChrome={false}
            panelProps={{
                portal: false,
                anchor: 'top start',
                style: { height: 38 * markets.length + 32 + 40 },
            }}
            buttonProps={{
                className:
                    'flex min-h-9 min-w-32 cursor-pointer items-center justify-between gap-1 rounded-md border border-secondaryLine bg-bottom px-2 py-1 text-sm font-semibold text-main focus:outline-none focus-visible:ring-2 focus-visible:ring-highlight',
            }}
            button={
                <>
                    <span>{market?.title ? resolveTeamName(market.title) : ''}</span>
                    <ChevronDownIcon className="size-4 text-secondary" />
                </>
            }
            panelClassName="no-scrollbar absolute bottom-full right-0 z-30 w-[400px] !max-w-[80vw] -translate-y-3 rounded-lg bg-lightBottom py-4 text-medium shadow-popover [--anchor-max-height:224px] dark:border dark:border-line dark:bg-darkBottom dark:shadow-none"
        >
            {({ close }) => (
                <>
                    <h1 className="h-7 px-4 text-lg font-bold text-main">
                        <Trans>Markets</Trans>
                    </h1>
                    <div className="mt-2 space-y-1">
                        {markets.map((market) => (
                            <ClickableButton
                                key={market.id}
                                className={cn(
                                    'flex h-[34px] w-full items-center gap-3 truncate px-4 transition duration-150 ease-in hover:bg-lightBg',
                                    market.id === marketId ? 'font-semibold' : '',
                                )}
                                onClick={() => {
                                    if (eventSlug && eventTitle) {
                                        capturePolymarketEventTopHolderChangeMarketClick(
                                            eventSlug,
                                            eventTitle,
                                            market.slug || market.id,
                                            market.title,
                                            '',
                                        );
                                    }
                                    onSelect(market.id);
                                    close();
                                }}
                            >
                                <span className="min-w-0 flex-1 truncate text-left text-sm font-medium text-main">
                                    {resolveTeamName(market.title)}
                                </span>
                                <CircleCheckboxIcon checked={market.id === marketId} />
                            </ClickableButton>
                        ))}
                    </div>
                </>
            )}
        </FilterPopover>
    );
});

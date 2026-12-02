'use client';

import type { NetworkType } from '@dimensiondev/enums';
import { TimeRangeFilter } from '@dimensiondev/enums';
import { FilterIcon } from '@dimensiondev/icons/FilterIcon';
import { ChainIcon } from '@dimensiondev/ui/ChainIcon';
import { Tab, Tabs } from '@dimensiondev/ui/Tabs';
import { cn } from '@dimensiondev/utils/cn';
import { getEnumAsArray } from '@dimensiondev/utils/getEnumAsArray';
import { Popover, PopoverButton, PopoverPanel } from '@headlessui/react';
import { Trans } from '@lingui/react/macro';
import { memo, useMemo } from 'react';

import { ChainFilterSection } from '#/components/ChainFilterSection.js';
import { resolveTimeRangeShortName } from '#/helpers/resolveTimeRangeName.js';

interface FilterPanelProps {
    selectedChainId: number | null;
    selectedTimeRange?: TimeRangeFilter;
    validChains?: Array<{ id: number; name: string; networkType: NetworkType }>;
    onChainChange: (chainId: number | null) => void;
    onTimeRangeChange?: (timeRange: TimeRangeFilter) => void;
    className?: string;
    iconSize?: number;
    chainIconSize?: number;
    enableTimeRange?: boolean;
    disableChainChange?: boolean;
}

export const FilterPanel = memo(function FilterPanel({
    selectedChainId,
    validChains,
    onChainChange,
    selectedTimeRange,
    onTimeRangeChange,
    className,
    disableChainChange = false,
    enableTimeRange = false,
    iconSize = 24,
    chainIconSize = 20,
}: FilterPanelProps) {
    const Icon = useMemo(() => {
        if (selectedChainId === null) return <FilterIcon width={iconSize} height={iconSize} />;
        return <ChainIcon chainId={selectedChainId} size={chainIconSize} />;
    }, [selectedChainId, iconSize, chainIconSize]);

    return (
        <Popover className={cn('relative flex items-center justify-center', className)}>
            <PopoverButton className="flex items-center gap-2 rounded p-2 outline-none focus-visible:ring-2 focus-visible:ring-highlight">
                {selectedTimeRange && enableTimeRange ? (
                    <span className="flex items-center text-xs leading-[18px] text-main">
                        {resolveTimeRangeShortName(selectedTimeRange)}
                    </span>
                ) : null}
                {Icon}
            </PopoverButton>
            <PopoverPanel
                className="absolute right-0 top-10 z-50 flex min-w-[320px] flex-col gap-2 rounded-lg bg-lightBottom text-main shadow-lightS3 dark:bg-darkBottom"
                transition
            >
                <div className="flex flex-col gap-4 p-4">
                    <ChainFilterSection
                        selectedChainId={selectedChainId}
                        validChains={validChains}
                        onChainChange={onChainChange}
                        disableChainChange={disableChainChange}
                    />

                    {enableTimeRange ? (
                        <div className="flex flex-col gap-2">
                            <div className="text-sm font-normal text-second">
                                <Trans>Time range filter</Trans>
                            </div>
                            <Tabs
                                value={selectedTimeRange ?? TimeRangeFilter.OneHour}
                                onChange={(value) => onTimeRangeChange?.(value)}
                            >
                                {getEnumAsArray(TimeRangeFilter).map((timeRange) => (
                                    <Tab key={timeRange.value} value={timeRange.value}>
                                        {resolveTimeRangeShortName(timeRange.value)}
                                    </Tab>
                                ))}
                            </Tabs>
                        </div>
                    ) : null}
                </div>
            </PopoverPanel>
        </Popover>
    );
});

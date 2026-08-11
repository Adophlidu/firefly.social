'use client';

import ArrowDownIcon from '@dimensiondev/assets/arrow-line-down.svg';
import FilterIcon from '@dimensiondev/assets/filter.svg';
import { NetworkType, TimeRangeFilter } from '@dimensiondev/enums';
import { classNames } from '@dimensiondev/utils/classNames';
import { getEnumAsArray } from '@dimensiondev/utils/getEnumAsArray';
import { Popover, PopoverButton, PopoverPanel } from '@headlessui/react';
import { Trans } from '@lingui/react/macro';
import { memo, useMemo, useState } from 'react';

import { ChainFilterSection } from '#/components/ChainFilterSection.js';
import { ChainIcon } from '#/components/ChainIcon.js';
import { resolveTimeRangeName, resolveTimeRangeShortName } from '#/helpers/resolveTimeRangeName.js';

interface FilterPanelProps {
    selectedChainId: number | null;
    selectedTimeRange?: TimeRangeFilter;
    networkType?: NetworkType;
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
    networkType,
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
    const [timeRangeExpanded, setTimeRangeExpanded] = useState(false);
    const Icon = useMemo(() => {
        if (selectedChainId === 101) {
            return <ChainIcon chainId={101} networkType={NetworkType.Solana} size={chainIconSize} />;
        } else if (selectedChainId === null) {
            return <FilterIcon width={iconSize} height={iconSize} />;
        }
        return <ChainIcon chainId={selectedChainId} size={chainIconSize} />;
    }, [selectedChainId, iconSize, chainIconSize]);

    return (
        <Popover className={classNames('relative flex items-center justify-center', className)}>
            <PopoverButton className="flex items-center gap-2 p-2 outline-none">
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
                        networkType={networkType}
                        validChains={validChains}
                        onChainChange={onChainChange}
                        disableChainChange={disableChainChange}
                    />

                    {enableTimeRange ? (
                        <>
                            <div className="text-sm font-normal text-second">
                                <Trans>Time range filter</Trans>
                            </div>
                            <div
                                className="flex h-[30px] cursor-pointer items-center rounded-lg bg-bg px-3 py-[7px]"
                                onClick={() => {
                                    setTimeRangeExpanded(!timeRangeExpanded);
                                }}
                            >
                                {resolveTimeRangeName(selectedTimeRange ?? TimeRangeFilter.OneHour)}
                                <ArrowDownIcon
                                    className={classNames('ml-auto size-4', timeRangeExpanded ? 'rotate-180' : '')}
                                />
                            </div>
                            {timeRangeExpanded ? (
                                <div className="flex flex-col gap-0.5">
                                    {getEnumAsArray(TimeRangeFilter).map((timeRange) => (
                                        <div
                                            key={timeRange.value}
                                            className="flex w-full cursor-pointer flex-row items-center gap-2 rounded-lg bg-clip-padding p-2 hover:bg-bg"
                                            onClick={() => {
                                                onTimeRangeChange?.(timeRange.value);
                                                setTimeRangeExpanded(false);
                                            }}
                                        >
                                            {resolveTimeRangeName(timeRange.value)}
                                        </div>
                                    ))}
                                </div>
                            ) : null}
                        </>
                    ) : null}
                </div>
            </PopoverPanel>
        </Popover>
    );
});

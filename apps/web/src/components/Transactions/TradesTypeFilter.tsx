'use client';

import type { NetworkType } from '@dimensiondev/enums';
import { FilterIcon } from '@dimensiondev/icons/FilterIcon';
import { Tooltip } from '@dimensiondev/ui/Tooltip';
import { Popover, PopoverButton, PopoverPanel } from '@headlessui/react';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { memo, type ReactNode, useEffect } from 'react';

import { ChainFilterSection } from '#/components/ChainFilterSection.js';
import { TypeFilter } from '#/components/TypeFilter/index.js';
import {
    type TradesFilterNamespace,
    type TradesTypeFilterValue,
    useTradesTypeFilterStore,
} from '#/store/useTradesTypeFilterStore.js';
import { useTransactionsStateStore } from '#/store/useTransactionsStore.js';

const TYPE_OPTIONS: Array<{ value: TradesTypeFilterValue; label: ReactNode }> = [
    { value: 'token', label: <Trans>Token</Trans> },
    { value: 'hyperliquid', label: <Trans>Hyperliquid</Trans> },
];

interface TradesTypeFilterProps {
    namespace: TradesFilterNamespace;
    /** Omit for all-chains filtering (Following); pass Ethereum for the profile filter. */
    networkType?: NetworkType;
    /** telemetry page_source; 'home' for Following, 'profile' for the profile trades filter. */
    pageSource?: 'home' | 'profile';
    /** Leaves the chain section out, for a feed whose endpoint cannot filter by chain. */
    hideChainFilter?: boolean;
}

export const TradesTypeFilter = memo<TradesTypeFilterProps>(function TradesTypeFilter({
    namespace,
    networkType,
    pageSource = 'profile',
    hideChainFilter = false,
}) {
    const { selectedTypes, setTypes } = useTradesTypeFilterStore(namespace);
    const { selectedChainId, validChains, setSelectedChainId } = useTransactionsStateStore(networkType);

    // The chain filter only applies to chain-sensitive types (Token). Empty selection
    // (= all, which includes Token/Swap) keeps it enabled; it is greyed out only when a
    // type has been explicitly selected and Token is not among them.
    const chainDisabled = selectedTypes.length > 0 && !selectedTypes.includes('token');

    // Reset back to All Chains whenever the chain filter becomes disabled, so we never
    // leave a stale selection (e.g. Ethereum) visible-but-unselectable.
    useEffect(() => {
        if (chainDisabled && selectedChainId !== null) setSelectedChainId(null);
    }, [chainDisabled, selectedChainId, setSelectedChainId]);

    return (
        <Popover className="relative flex items-center justify-center">
            <Tooltip content={<Trans>Filter</Trans>} placement="top">
                <PopoverButton
                    aria-label={t`Filter`}
                    className="rounded p-2 outline-none focus-visible:ring-2 focus-visible:ring-highlight"
                >
                    <FilterIcon width={24} height={24} />
                </PopoverButton>
            </Tooltip>
            <PopoverPanel
                className="absolute right-0 top-10 z-50 flex min-w-[320px] flex-col gap-2 rounded-lg bg-lightBottom text-main shadow-lightS3 dark:bg-darkBottom"
                transition
            >
                <div className="flex flex-col gap-4 p-4">
                    {hideChainFilter ? null : (
                        <ChainFilterSection
                            selectedChainId={selectedChainId}
                            validChains={validChains}
                            onChainChange={setSelectedChainId}
                            disableChainChange={chainDisabled}
                            pageSource={pageSource}
                        />
                    )}

                    <TypeFilter
                        multiple
                        options={TYPE_OPTIONS}
                        selectedOptions={selectedTypes}
                        onOptionsChange={(values: TradesTypeFilterValue[]) => {
                            setTypes(values);
                        }}
                    />
                </div>
            </PopoverPanel>
        </Popover>
    );
});

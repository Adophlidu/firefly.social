'use client';

import FilterIcon from '@dimensiondev/assets/filter.svg';
import type { NetworkType } from '@dimensiondev/enums';
import { Popover, PopoverButton, PopoverPanel } from '@headlessui/react';
import { Trans } from '@lingui/react/macro';
import { memo, type ReactNode } from 'react';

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
    networkType: NetworkType;
}

export const TradesTypeFilter = memo<TradesTypeFilterProps>(function TradesTypeFilter({ namespace, networkType }) {
    const { selectedTypes, setTypes } = useTradesTypeFilterStore(namespace);
    const { selectedChainId, validChains, setSelectedChainId } = useTransactionsStateStore(networkType);

    return (
        <Popover className="relative flex items-center justify-center">
            <PopoverButton className="p-2 outline-none">
                <FilterIcon width={24} height={24} />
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
                        onChainChange={setSelectedChainId}
                        pageSource="profile"
                    />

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

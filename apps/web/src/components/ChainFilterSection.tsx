'use client';

import ArrowDownIcon from '@dimensiondev/assets/arrow-line-down.svg';
import CheckIcon from '@dimensiondev/assets/check.svg';
import EvmChainsIcon from '@dimensiondev/assets/evm-chains.svg';
import type { NetworkType } from '@dimensiondev/enums';
import { classNames } from '@dimensiondev/utils/classNames';
import { Trans } from '@lingui/react/macro';
import { memo, useState } from 'react';

import { ChainIcon } from '#/components/ChainIcon.js';
import { captureChainFilterTabEvent } from '#/providers/telemetry/captureFilterTabEvent.js';
import { chainsList } from '#/store/useTransactionsStore.js';

interface ChainFilterSectionProps {
    selectedChainId: number | null;
    networkType?: NetworkType;
    validChains?: Array<{ id: number; name: string; networkType: NetworkType }>;
    onChainChange: (chainId: number | null) => void;
    disableChainChange?: boolean;
    /** telemetry page_source; 'home' for the Swap/home filter, 'profile' for the profile trades filter */
    pageSource?: 'home' | 'profile';
}

/**
 * The "Chain filter" section (header + collapsible summary row + option list),
 * extracted from FilterPanel so it can be embedded in other popovers (e.g. the
 * unified profile Trades filter) without re-implementing the chain UI.
 */
export const ChainFilterSection = memo(function ChainFilterSection({
    selectedChainId,
    networkType,
    validChains,
    onChainChange,
    disableChainChange = false,
    pageSource = 'home',
}: ChainFilterSectionProps) {
    const chains = validChains ?? chainsList;
    const [expanded, setExpanded] = useState(false);

    return (
        <div className="flex flex-col gap-4">
            <div className="text-sm font-normal text-second">
                <Trans>Chain filter</Trans>
            </div>
            <div
                className="flex h-[30px] cursor-pointer items-center rounded-lg bg-bg px-3 py-[7px]"
                onClick={() => {
                    if (disableChainChange) return;
                    setExpanded(!expanded);
                }}
            >
                {selectedChainId ? (
                    <div className="flex items-center gap-2 text-sm font-normal text-main">
                        <ChainIcon chainId={selectedChainId} size={15} networkType={networkType} />
                        {chains.find(({ id }) => id === selectedChainId)?.name}
                    </div>
                ) : (
                    <div className="flex items-center gap-2 text-sm font-normal text-main">
                        <EvmChainsIcon className="size-[18px]" />
                        <Trans>All Chains</Trans>
                    </div>
                )}

                {!disableChainChange ? (
                    <ArrowDownIcon className={classNames('ml-auto size-4', expanded ? 'rotate-180' : '')} />
                ) : null}
            </div>
            {expanded ? (
                <div className="flex flex-col gap-0.5">
                    <div
                        className="flex w-full cursor-pointer flex-row items-center gap-2 rounded-lg bg-clip-padding p-2 hover:bg-bg"
                        onClick={() => {
                            if (disableChainChange) return;
                            onChainChange(null);
                            setExpanded(false);
                            captureChainFilterTabEvent(pageSource);
                        }}
                    >
                        <div className="flex h-[20px] items-center gap-2 text-sm font-normal text-main">
                            <EvmChainsIcon className="size-[18px]" />
                            <span>
                                <Trans>All Chains</Trans>
                            </span>
                        </div>
                        <div className="ml-auto">
                            {!selectedChainId ? <CheckIcon width={15} height={15} className="text-highlight" /> : null}
                        </div>
                    </div>
                    {chains.map(({ id, name, networkType }) => (
                        <div
                            key={id}
                            className="flex w-full cursor-pointer flex-row items-center gap-2 rounded-lg bg-clip-padding p-2 hover:bg-bg"
                            onClick={() => {
                                if (disableChainChange) return;
                                onChainChange(id);
                                setExpanded(false);
                                captureChainFilterTabEvent(pageSource, `${id}`, name);
                            }}
                        >
                            <div className="flex h-[20px] items-center gap-2 text-sm font-normal text-main">
                                <ChainIcon chainId={id} size={15} networkType={networkType} />
                                <span>{name}</span>
                            </div>
                            <div className="ml-auto">
                                {selectedChainId === id ? (
                                    <CheckIcon width={15} height={15} className="text-highlight" />
                                ) : null}
                            </div>
                        </div>
                    ))}
                </div>
            ) : null}
        </div>
    );
});

'use client';

import EvmChainsIcon from '@dimensiondev/assets/evm-chains.svg';
import type { NetworkType } from '@dimensiondev/enums';
import { CheckIcon } from '@dimensiondev/icons/CheckIcon';
import { ChevronDownIcon } from '@dimensiondev/icons/ChevronDownIcon';
import { ChainIcon } from '@dimensiondev/ui/ChainIcon';
import { cn } from '@dimensiondev/utils/cn';
import { Trans } from '@lingui/react/macro';
import { memo, useState } from 'react';

import { captureChainFilterTabEvent } from '#/providers/telemetry/captureFilterTabEvent.js';
import { chainsList } from '#/store/useTransactionsStore.js';

interface ChainFilterSectionProps {
    selectedChainId: number | null;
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
                className="flex h-10 cursor-pointer items-center rounded-lg bg-bg px-3"
                onClick={() => {
                    if (disableChainChange) return;
                    setExpanded(!expanded);
                }}
            >
                {selectedChainId ? (
                    <div className="flex items-center gap-2 text-sm font-medium text-main">
                        <ChainIcon chainId={selectedChainId} size={20} />
                        {chains.find(({ id }) => id === selectedChainId)?.name}
                    </div>
                ) : (
                    <div className="flex items-center gap-2 text-sm font-medium text-main">
                        <EvmChainsIcon className="size-5" />
                        <Trans>All Chains</Trans>
                    </div>
                )}

                {!disableChainChange ? (
                    <ChevronDownIcon
                        className={cn('ml-auto size-4 shrink-0 text-secondary transition-transform', {
                            'rotate-180': expanded,
                        })}
                    />
                ) : null}
            </div>
            {expanded ? (
                <div className="flex flex-col gap-0.5">
                    <div
                        className="flex h-10 w-full cursor-pointer flex-row items-center gap-4 rounded-lg bg-clip-padding px-3 hover:bg-bg"
                        onClick={() => {
                            if (disableChainChange) return;
                            onChainChange(null);
                            setExpanded(false);
                            captureChainFilterTabEvent(pageSource);
                        }}
                    >
                        <div className="flex items-center gap-2 text-sm font-medium text-main">
                            <EvmChainsIcon className="size-5" />
                            <span>
                                <Trans>All Chains</Trans>
                            </span>
                        </div>
                        <div className="ml-auto">
                            {!selectedChainId ? <CheckIcon className="size-4 shrink-0 text-highlight" /> : null}
                        </div>
                    </div>
                    {chains.map(({ id, name }) => (
                        <div
                            key={id}
                            className="flex h-10 w-full cursor-pointer flex-row items-center gap-4 rounded-lg bg-clip-padding px-3 hover:bg-bg"
                            onClick={() => {
                                if (disableChainChange) return;
                                onChainChange(id);
                                setExpanded(false);
                                captureChainFilterTabEvent(pageSource, `${id}`, name);
                            }}
                        >
                            <div className="flex items-center gap-2 text-sm font-medium text-main">
                                <ChainIcon chainId={id} size={20} />
                                <span>{name}</span>
                            </div>
                            <div className="ml-auto">
                                {selectedChainId === id ? (
                                    <CheckIcon className="size-4 shrink-0 text-highlight" />
                                ) : null}
                            </div>
                        </div>
                    ))}
                </div>
            ) : null}
        </div>
    );
});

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
    const options = [{ id: null, name: null }, ...chains] as Array<{ id: number | null; name: string | null }>;
    const selectedName = chains.find(({ id }) => id === selectedChainId)?.name;
    // A locked filter shows only the forced choice and cannot be opened.
    const listVisible = expanded && !disableChainChange;

    return (
        <div className="flex flex-col gap-2">
            <div className="text-sm font-normal text-second">
                <Trans>Chain filter</Trans>
            </div>
            <button
                type="button"
                aria-expanded={listVisible}
                disabled={disableChainChange}
                className={cn(
                    'flex h-10 w-full items-center gap-2 rounded-lg bg-bg px-3 text-left text-sm font-medium text-main',
                    disableChainChange ? 'cursor-default' : 'cursor-pointer',
                )}
                onClick={() => setExpanded(!expanded)}
            >
                {selectedChainId === null ? (
                    <EvmChainsIcon className="size-5" />
                ) : (
                    <ChainIcon chainId={selectedChainId} size={20} />
                )}
                <span>{selectedChainId === null ? <Trans>All Chains</Trans> : selectedName}</span>
                {!disableChainChange ? (
                    <ChevronDownIcon
                        className={cn(
                            'ml-auto size-4 shrink-0 text-secondary transition-transform',
                            listVisible ? 'rotate-180' : '',
                        )}
                    />
                ) : null}
            </button>
            {listVisible ? (
                <div className="flex flex-col gap-0.5">
                    {options.map(({ id, name }) => {
                        const selected = selectedChainId === id;
                        return (
                            <button
                                key={id ?? 'all'}
                                type="button"
                                aria-pressed={selected}
                                className="flex h-10 w-full cursor-pointer items-center gap-2 rounded-lg px-3 text-left text-sm font-medium text-main hover:bg-bg"
                                onClick={() => {
                                    setExpanded(false);
                                    if (selected) return;
                                    onChainChange(id);
                                    if (id === null) captureChainFilterTabEvent(pageSource);
                                    else captureChainFilterTabEvent(pageSource, `${id}`, name ?? '');
                                }}
                            >
                                {id === null ? (
                                    <EvmChainsIcon className="size-5" />
                                ) : (
                                    <ChainIcon chainId={id} size={20} />
                                )}
                                <span>{id === null ? <Trans>All Chains</Trans> : name}</span>
                                {selected ? <CheckIcon className="ml-auto size-4 shrink-0 text-highlight" /> : null}
                            </button>
                        );
                    })}
                </div>
            ) : null}
        </div>
    );
});

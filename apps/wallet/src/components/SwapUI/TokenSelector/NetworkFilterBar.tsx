import GlobeIcon from '@dimensiondev/assets/global.svg';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { memo } from 'react';

import { cn } from '#/lib/utils.js';

export type StockNetworkId = string | number;

export interface StockNetworkFilterOption {
    id: StockNetworkId;
    name: string;
}

export interface NetworkFilterBarProps {
    networks: readonly StockNetworkFilterOption[];
    value: StockNetworkId | null;
    onValueChange: (value: StockNetworkId | null) => void;
    onOpenNetworkMenu: () => void;
    networkMenuOpen?: boolean;
    hideAll?: boolean;
    className?: string;
}

function getPillClassName(selected: boolean): string {
    return cn(
        'h-8 shrink-0 rounded-full px-3 text-sm font-semibold leading-5 outline-none transition-colors focus-visible:ring-2 focus-visible:ring-main focus-visible:ring-offset-2',
        selected ? 'bg-main text-primaryBottom' : 'bg-primaryBottom text-main hover:bg-lightBg',
    );
}

export const NetworkFilterBar = memo(function NetworkFilterBar({
    networks,
    value,
    onValueChange,
    onOpenNetworkMenu,
    networkMenuOpen,
    hideAll = false,
    className,
}: NetworkFilterBarProps) {
    return (
        <div className={cn('flex h-12 items-center gap-1.5 bg-bg02 px-4', className)}>
            <div className="relative min-w-0 flex-1 overflow-hidden">
                <div className="no-scrollbar flex gap-2 overflow-x-auto pr-4">
                    {hideAll ? null : (
                        <button
                            type="button"
                            aria-pressed={value === null}
                            className={getPillClassName(value === null)}
                            onClick={() => onValueChange(null)}
                        >
                            <Trans>All</Trans>
                        </button>
                    )}
                    {networks.map((network) => {
                        const selected = network.id === value;
                        return (
                            <button
                                key={network.id}
                                type="button"
                                aria-pressed={selected}
                                className={getPillClassName(selected)}
                                onClick={() => onValueChange(network.id)}
                            >
                                {network.name}
                            </button>
                        );
                    })}
                </div>
                <div className="pointer-events-none absolute right-0 top-0 h-8 w-6 bg-gradient-to-l from-bg02 to-transparent" />
            </div>
            <button
                type="button"
                aria-label={t`Choose a network`}
                aria-expanded={networkMenuOpen}
                onClick={onOpenNetworkMenu}
                className="flex size-8 shrink-0 items-center justify-center rounded-lg text-main outline-none hover:bg-lightBg focus-visible:ring-2 focus-visible:ring-main"
            >
                <GlobeIcon className="size-5" aria-hidden />
            </button>
        </div>
    );
});

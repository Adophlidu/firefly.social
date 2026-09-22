import GlobeIcon from '@dimensiondev/assets/global.svg';
import { classNames } from '@dimensiondev/utils/classNames';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { memo, useEffect, useRef } from 'react';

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
    return classNames(
        'h-8 shrink-0 rounded-full px-3 text-sm leading-5 outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ui-v2-text-primary focus-visible:ring-offset-2 focus-visible:ring-offset-ui-v2-surface-background',
        selected
            ? 'bg-ui-v2-surface-neutral font-semibold text-ui-v2-text-inverse'
            : 'bg-ui-v2-surface-base font-medium text-ui-v2-text-primary hover:bg-ui-v2-surface-elevated',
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
    const scrollRef = useRef<HTMLDivElement>(null);

    // Scroll to selected chain button when selectedChainId changes
    useEffect(() => {
        if (!scrollRef.current) return;

        const button = scrollRef.current.querySelector(
            `button[data-chain-id="${value || 'all'}"]`,
        ) as HTMLButtonElement | null;
        if (!button) return;

        button.scrollIntoView({ behavior: 'smooth', inline: 'center' });
    }, [value]);

    return (
        <div className={classNames('flex h-12 items-center gap-1.5 bg-ui-v2-surface-background px-4', className)}>
            <div className="relative min-w-0 flex-1 overflow-hidden">
                <div ref={scrollRef} className="no-scrollbar flex gap-2 overflow-x-auto pr-4">
                    {hideAll ? null : (
                        <button
                            type="button"
                            data-chain-id="all"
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
                                data-chain-id={network.id}
                                onClick={() => onValueChange(network.id)}
                            >
                                {network.name}
                            </button>
                        );
                    })}
                </div>
            </div>
            <button
                type="button"
                aria-label={t`Choose a network`}
                aria-expanded={networkMenuOpen}
                onClick={onOpenNetworkMenu}
                className="relative z-10 flex size-8 shrink-0 items-center justify-center rounded-lg bg-ui-v2-surface-background text-ui-v2-text-primary shadow-[-4px_0_4px_rgba(0,0,0,0.08)] outline-none hover:bg-ui-v2-surface-elevated focus-visible:ring-2 focus-visible:ring-ui-v2-text-primary"
            >
                <GlobeIcon className="size-5" aria-hidden />
            </button>
        </div>
    );
});

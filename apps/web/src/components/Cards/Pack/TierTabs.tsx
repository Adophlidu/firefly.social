'use client';

import { formatTierChance } from '@dimensiondev/renaiss/formatTierChance';
import { formatUsdCents } from '@dimensiondev/renaiss/formatUsdCents';
import { getTierColor } from '@dimensiondev/renaiss/getTierColor';
import type { CardPackTier } from '@dimensiondev/renaiss/types';
import { cn } from '@dimensiondev/utils/cn';
import { Trans } from '@lingui/react/macro';
import { capitalize } from 'lodash-es';
import { type KeyboardEvent, memo, useMemo, useRef } from 'react';

interface TierTabsProps {
    tiers: CardPackTier[];
    /** The selected tier `name`. */
    selected: string | null;
    onSelect: (name: string) => void;
    className?: string;
}

/** Rarest first: a higher `tier` number is rarer. */
export function sortTiersByRarity(tiers: CardPackTier[]) {
    return [...tiers].sort((a, b) => b.tier - a.tier);
}

function TierName({ name }: { name: string }) {
    // Single letters (S, A, B…) read as "Tier S"; named tiers (legendary, TOP…) are title-cased.
    if (name.length === 1) return <Trans>Tier {name}</Trans>;
    return <>{capitalize(name)}</>;
}

function formatTierRange(tier: CardPackTier) {
    const min = tier.minBuybackBaseValueInUsd ? formatUsdCents(tier.minBuybackBaseValueInUsd) : null;
    const max = tier.maxBuybackBaseValueInUsd ? formatUsdCents(tier.maxBuybackBaseValueInUsd) : null;
    if (min && max) return min === max ? min : `${min} – ${max}`;
    return min ?? max;
}

export const TierTabs = memo(function TierTabs({ tiers, selected, onSelect, className }: TierTabsProps) {
    const sorted = useMemo(() => sortTiersByRarity(tiers), [tiers]);
    const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
    const selectedIndex = Math.max(
        0,
        sorted.findIndex((tier) => tier.name === selected),
    );

    const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
        const lastIndex = sorted.length - 1;
        const nextIndex = (() => {
            switch (event.key) {
                case 'ArrowRight':
                case 'ArrowDown':
                    return selectedIndex >= lastIndex ? 0 : selectedIndex + 1;
                case 'ArrowLeft':
                case 'ArrowUp':
                    return selectedIndex <= 0 ? lastIndex : selectedIndex - 1;
                case 'Home':
                    return 0;
                case 'End':
                    return lastIndex;
                default:
                    return null;
            }
        })();
        if (nextIndex === null || !sorted[nextIndex]) return;
        event.preventDefault();
        onSelect(sorted[nextIndex].name);
        tabRefs.current[nextIndex]?.focus();
    };

    if (!sorted.length) return null;

    return (
        <div
            role="tablist"
            aria-orientation="horizontal"
            className={cn('no-scrollbar flex gap-2 overflow-x-auto p-px', className)}
            onKeyDown={onKeyDown}
        >
            {sorted.map((tier, index) => {
                const isSelected = index === selectedIndex;
                const palette = getTierColor(tier.name);
                const range = formatTierRange(tier);
                return (
                    <button
                        key={`${tier.tier}-${tier.name}`}
                        ref={(node) => {
                            tabRefs.current[index] = node;
                        }}
                        type="button"
                        role="tab"
                        aria-selected={isSelected}
                        tabIndex={isSelected ? 0 : -1}
                        className={cn(
                            'flex min-w-[120px] flex-1 flex-col items-start gap-0.5 rounded-[10px] px-2.5 py-2 text-left outline-none focus-visible:ring-2 focus-visible:ring-highlight',
                            isSelected ? 'text-white' : 'bg-primaryBottom text-main ring-1 ring-line hover:bg-bg',
                        )}
                        style={isSelected ? { background: palette.background, color: palette.foreground } : undefined}
                        onClick={() => onSelect(tier.name)}
                    >
                        <span className="flex items-center gap-1.5 text-xs font-semibold leading-[15px]">
                            <span
                                aria-hidden
                                className={cn('size-2 shrink-0 rounded-full', isSelected ? 'bg-white/70' : '')}
                                style={isSelected ? undefined : { background: palette.background }}
                            />
                            <TierName name={tier.name} />
                        </span>
                        <span
                            className={cn(
                                'whitespace-nowrap text-[9px] font-semibold leading-3',
                                isSelected ? 'text-white/70' : 'text-third',
                            )}
                        >
                            {range ? `${range} ` : null}
                            <span className="font-normal">{formatTierChance(tier.chance)}</span>
                        </span>
                    </button>
                );
            })}
        </div>
    );
});

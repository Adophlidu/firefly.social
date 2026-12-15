'use client';

import { ChevronLeftIcon } from '@dimensiondev/icons/ChevronLeftIcon';
import { ChevronRightIcon } from '@dimensiondev/icons/ChevronRightIcon';
import { formatTierChance } from '@dimensiondev/renaiss/formatTierChance';
import { formatUsdCents } from '@dimensiondev/renaiss/formatUsdCents';
import { getTierColor } from '@dimensiondev/renaiss/getTierColor';
import type { CardPackTier } from '@dimensiondev/renaiss/types';
import { IconButton } from '@dimensiondev/ui/IconButton';
import { useScrollArrows } from '@dimensiondev/ui/useScrollArrows';
import { cn } from '@dimensiondev/utils/cn';
import { Trans, useLingui } from '@lingui/react/macro';
import { capitalize } from 'lodash-es';
import { type CSSProperties, type KeyboardEvent, memo, useEffect, useMemo, useRef } from 'react';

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

/** Width of the fade at an edge that has tiers past it; the scroll arrow sits inside it. */
const EDGE_FADE = 48;

function getEdgeMask(fadeLeft: boolean, fadeRight: boolean): CSSProperties | undefined {
    if (!fadeLeft && !fadeRight) return undefined;
    const left = fadeLeft ? `transparent, #000 ${EDGE_FADE}px` : '#000';
    const right = fadeRight ? `#000 calc(100% - ${EDGE_FADE}px), transparent` : '#000';
    const mask = `linear-gradient(90deg, ${left}, ${right})`;
    return { maskImage: mask, WebkitMaskImage: mask };
}

/** Scrolls `tab` into the visible part of `list`, clear of the edge fades. */
function revealTab(list: HTMLElement, tab: HTMLElement) {
    const start = tab.offsetLeft - list.offsetLeft;
    const end = start + tab.offsetWidth;
    if (start - EDGE_FADE < list.scrollLeft) {
        list.scrollTo({ left: Math.max(0, start - EDGE_FADE), behavior: 'smooth' });
    } else if (end + EDGE_FADE > list.scrollLeft + list.clientWidth) {
        list.scrollTo({ left: end + EDGE_FADE - list.clientWidth, behavior: 'smooth' });
    }
}

function formatTierRange(tier: CardPackTier) {
    const min = tier.minBuybackBaseValueInUsd ? formatUsdCents(tier.minBuybackBaseValueInUsd) : null;
    const max = tier.maxBuybackBaseValueInUsd ? formatUsdCents(tier.maxBuybackBaseValueInUsd) : null;
    if (min && max) return min === max ? min : `${min} – ${max}`;
    return min ?? max;
}

export const TierTabs = memo(function TierTabs({ tiers, selected, onSelect, className }: TierTabsProps) {
    const sorted = useMemo(() => sortTiersByRarity(tiers), [tiers]);
    const { t } = useLingui();
    const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
    const listRef = useRef<HTMLDivElement>(null);
    const { hiddenLeft, hiddenRight, scrollBy, onScroll, refresh } = useScrollArrows(listRef);
    const selectedIndex = Math.max(
        0,
        sorted.findIndex((tier) => tier.name === selected),
    );

    useEffect(() => {
        refresh();
    }, [sorted, refresh]);

    // Keep the selected tier in view, also when it is picked by keyboard or arrives from the URL.
    useEffect(() => {
        const list = listRef.current;
        const tab = tabRefs.current[selectedIndex];
        if (list && tab) revealTab(list, tab);
    }, [selectedIndex, sorted]);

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
        <div className={cn('relative', className)}>
            <div
                ref={listRef}
                role="tablist"
                aria-orientation="horizontal"
                className="no-scrollbar flex gap-2 overflow-x-auto p-px"
                style={getEdgeMask(!hiddenLeft, !hiddenRight)}
                onScroll={onScroll}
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
                                'flex min-w-[120px] flex-[1_0_auto] flex-col items-start gap-0.5 rounded-[10px] px-2.5 py-2 text-left outline-none focus-visible:ring-2 focus-visible:ring-highlight',
                                isSelected ? 'text-white' : 'bg-primaryBottom text-main ring-1 ring-line hover:bg-bg',
                            )}
                            style={
                                isSelected ? { background: palette.background, color: palette.foreground } : undefined
                            }
                            onClick={() => onSelect(tier.name)}
                        >
                            {/* The odds are what players compare across tiers, so they sit on the name row at its weight. */}
                            <span className="flex w-full items-center gap-1.5 text-xs font-semibold leading-[15px]">
                                <span
                                    aria-hidden
                                    className={cn('size-2 shrink-0 rounded-full', isSelected ? 'bg-white/70' : '')}
                                    style={isSelected ? undefined : { background: palette.background }}
                                />
                                <span className="whitespace-nowrap">
                                    <TierName name={tier.name} />
                                </span>
                                <span className="ml-auto whitespace-nowrap pl-2 tabular-nums">
                                    {formatTierChance(tier.chance)}
                                </span>
                            </span>
                            {range ? (
                                <span
                                    className={cn(
                                        'whitespace-nowrap text-[9px] font-semibold leading-3',
                                        isSelected ? 'text-white/70' : 'text-third',
                                    )}
                                >
                                    {range}
                                </span>
                            ) : null}
                        </button>
                    );
                })}
            </div>
            {hiddenLeft ? null : (
                <IconButton
                    icon={ChevronLeftIcon}
                    label={t`Scroll tabs left`}
                    size="sm"
                    shape="circle"
                    tabIndex={-1}
                    className="absolute left-0 top-1/2 -translate-y-1/2"
                    onClick={() => scrollBy('left')}
                />
            )}
            {hiddenRight ? null : (
                <IconButton
                    icon={ChevronRightIcon}
                    label={t`Scroll tabs right`}
                    size="sm"
                    shape="circle"
                    tabIndex={-1}
                    className="absolute right-0 top-1/2 -translate-y-1/2"
                    onClick={() => scrollBy('right')}
                />
            )}
        </div>
    );
});

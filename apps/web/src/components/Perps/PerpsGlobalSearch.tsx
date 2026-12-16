'use client';

import { SearchIcon } from '@dimensiondev/icons/SearchIcon';
import { NoResultsFallback } from '@dimensiondev/ui/NoResultsFallback';
import { SearchInput } from '@dimensiondev/ui/SearchInput';
import { Skeleton } from '@dimensiondev/ui/Skeleton';
import { VirtualList } from '@dimensiondev/ui/VirtualList';
import { cn } from '@dimensiondev/utils/cn';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { type KeyboardEvent, memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { filterAndOrderPerpsMarkets, toRawPerpsMarketName } from '#/components/Perps/marketSelection.js';
import {
    PERPS_MARKET_CELL_HEIGHT,
    type PerpsMarketCellItem,
    PerpsMarketListCell,
} from '#/components/Perps/PerpsMarketListCell.js';
import { isSearchShortcut } from '#/helpers/isSearchShortcut.js';

interface Props {
    markets: PerpsMarketCellItem[];
    selectedCoin: string;
    favorites: ReadonlyMap<string, number>;
    favoriteDisabled: boolean;
    isLoading?: boolean;
    className?: string;
    onSelect: (coin: string) => void;
    onToggleFavorite: (coin: string) => void;
}

const DROPDOWN_MAX_HEIGHT = 336;
const SKELETON_KEYS = ['s0', 's1', 's2', 's3'] as const;

function getMarketKey(_: number, market: PerpsMarketCellItem) {
    return market.coin;
}

export const PerpsGlobalSearch = memo(function PerpsGlobalSearch({
    markets,
    selectedCoin,
    favorites,
    favoriteDisabled,
    isLoading = false,
    className,
    onSelect,
    onToggleFavorite,
}: Props) {
    const containerRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);
    const [query, setQuery] = useState('');
    const [open, setOpen] = useState(false);
    const [activeIndex, setActiveIndex] = useState(0);

    const results = useMemo(
        () =>
            filterAndOrderPerpsMarkets(
                markets.map((market) => {
                    const raw = toRawPerpsMarketName(market.coin).toLowerCase();
                    return {
                        ...market,
                        favorite: favorites.has(raw),
                        favoritedAt: favorites.get(raw),
                        isBackendListed: true,
                    };
                }),
                query,
                'all',
            ),
        [favorites, markets, query],
    );

    useEffect(() => {
        setActiveIndex(0);
    }, [query]);

    useEffect(() => {
        if (!open) return;
        const handlePointerDown = (event: MouseEvent) => {
            if (!containerRef.current?.contains(event.target as Node)) {
                setOpen(false);
            }
        };
        document.addEventListener('mousedown', handlePointerDown);
        return () => document.removeEventListener('mousedown', handlePointerDown);
    }, [open]);

    // `/` or ⌘K / Ctrl+K focuses the search from anywhere on the page. A hidden copy of the
    // search (the other breakpoint's header) and an open modal leave the key alone.
    useEffect(() => {
        const handleShortcut = (event: globalThis.KeyboardEvent) => {
            if (event.defaultPrevented) return;
            const input = inputRef.current;
            if (!input || input.offsetParent === null) return;
            if (!isSearchShortcut(event, event.target instanceof Element ? (event.target as HTMLElement) : null))
                return;
            if (document.querySelector('[role="dialog"][aria-modal="true"]')) return;
            event.preventDefault();
            input.focus();
            input.select();
        };
        document.addEventListener('keydown', handleShortcut);
        return () => document.removeEventListener('keydown', handleShortcut);
    }, []);

    const handleSelect = useCallback(
        (coin: string) => {
            onSelect(coin);
            setQuery('');
            setOpen(false);
            inputRef.current?.blur();
        },
        [onSelect],
    );

    const handleKeyDown = useCallback(
        (event: KeyboardEvent<HTMLInputElement>) => {
            if (event.key === 'Escape') {
                // A search input clears itself on Escape, and that change would reopen the list.
                event.preventDefault();
                setOpen(false);
                inputRef.current?.blur();
                return;
            }
            if (!open && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
                setOpen(true);
                return;
            }
            if (!results.length) return;
            if (event.key === 'ArrowDown') {
                event.preventDefault();
                setActiveIndex((current) => (current + 1) % results.length);
            } else if (event.key === 'ArrowUp') {
                event.preventDefault();
                setActiveIndex((current) => (current - 1 + results.length) % results.length);
            } else if (event.key === 'Enter') {
                event.preventDefault();
                const target = results[activeIndex] ?? results[0];
                if (target) handleSelect(target.coin);
            }
        },
        [activeIndex, handleSelect, open, results],
    );

    const renderRow = useCallback(
        (index: number, market: (typeof results)[number]) => (
            <PerpsMarketListCell
                coin={market.coin}
                maxLeverage={market.maxLeverage}
                szDecimals={market.szDecimals}
                lastPrice={market.lastPrice}
                priceChangeRatio={market.priceChangeRatio}
                volume={market.volume}
                favorite={market.favorite}
                selected={market.coin === selectedCoin}
                highlighted={index === activeIndex}
                favoriteDisabled={favoriteDisabled}
                onSelect={handleSelect}
                onToggleFavorite={onToggleFavorite}
            />
        ),
        [activeIndex, favoriteDisabled, handleSelect, onToggleFavorite, selectedCoin],
    );

    return (
        <div ref={containerRef} className={cn('relative w-full min-w-0', className)}>
            <div className="flex h-9 w-full items-center gap-2 rounded-xl border border-line bg-lightBg px-3 text-second transition-colors focus-within:border-highlight">
                <SearchIcon className="size-4 shrink-0 text-third" />
                <SearchInput
                    ref={inputRef}
                    aria-label={t`Search Perps markets`}
                    placeholder={t`Search Perps markets...`}
                    value={query}
                    className="min-w-0 flex-1 text-sm text-main placeholder:text-third [@media(pointer:coarse)]:text-base"
                    onFocus={() => setOpen(true)}
                    onChange={(event) => {
                        setQuery(event.target.value);
                        setOpen(true);
                    }}
                    onKeyDown={handleKeyDown}
                    onClear={() => {
                        setQuery('');
                        setOpen(true);
                        inputRef.current?.focus();
                    }}
                />
                {/* The shortcut hint steps aside once the box is in use. */}
                {!open && !query ? (
                    <kbd
                        aria-hidden
                        className="shrink-0 rounded border border-line px-1.5 font-sans text-xs leading-5 text-third max-md:hidden"
                    >
                        /
                    </kbd>
                ) : null}
            </div>

            {open ? (
                <div
                    role="listbox"
                    aria-label={t`Perps market search results`}
                    className="absolute inset-x-0 top-full z-dropdown mt-1.5 overflow-hidden rounded-2xl border border-secondaryLine bg-bgModal shadow-popover dark:shadow-none"
                >
                    {results.length ? (
                        <VirtualList
                            className="no-scrollbar"
                            style={{
                                height: Math.min(results.length * PERPS_MARKET_CELL_HEIGHT, DROPDOWN_MAX_HEIGHT),
                            }}
                            data={results}
                            fixedItemHeight={PERPS_MARKET_CELL_HEIGHT}
                            increaseViewportBy={PERPS_MARKET_CELL_HEIGHT * 4}
                            computeItemKey={getMarketKey}
                            itemContent={renderRow}
                        />
                    ) : isLoading ? (
                        <div className="flex flex-col gap-1.5 p-2">
                            {SKELETON_KEYS.map((key) => (
                                <Skeleton key={key} className="h-12 w-full rounded-lg" />
                            ))}
                        </div>
                    ) : (
                        <NoResultsFallback size="sm" message={<Trans>No markets found</Trans>} />
                    )}
                </div>
            ) : null}
        </div>
    );
});

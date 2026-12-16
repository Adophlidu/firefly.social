'use client';

import { SearchIcon } from '@dimensiondev/icons/SearchIcon';
import { StarIcon } from '@dimensiondev/icons/StarIcon';
import { ActionButton } from '@dimensiondev/ui/ActionButton';
import { NoResultsFallback } from '@dimensiondev/ui/NoResultsFallback';
import { SearchInput } from '@dimensiondev/ui/SearchInput';
import { Skeleton } from '@dimensiondev/ui/Skeleton';
import { VirtualList } from '@dimensiondev/ui/VirtualList';
import { cn } from '@dimensiondev/utils/cn';
import { handleTabReselect } from '@dimensiondev/utils/scrollTabListToTop';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { type KeyboardEvent, memo, type MouseEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { VirtuosoHandle } from 'react-virtuoso';

import { HOT_CATEGORY, usePerpsMarketCategories } from '#/components/Perps/hooks/usePerpsMarketCategories.js';
import {
    filterAndOrderPerpsMarkets,
    type PerpsMarketCategory,
    type PerpsMarketSort,
    type PerpsMarketSortKey,
    sortPerpsMarkets,
    toPerpsCoinDisplayName,
    toRawPerpsMarketName,
} from '#/components/Perps/marketSelection.js';
import {
    PERPS_MARKET_CELL_HEIGHT,
    type PerpsMarketCellItem,
    PerpsMarketListCell,
} from '#/components/Perps/PerpsMarketListCell.js';
import { PerpsMarketSortHeader } from '#/components/Perps/PerpsMarketSortHeader.js';
import styles from '#/components/Perps/PerpsResponsive.module.css';
import { openLoginModal } from '#/controllers/openLoginModal.js';

interface Props {
    markets: PerpsMarketCellItem[];
    selectedCoin: string;
    isLoading?: boolean;
    hotCoins?: ReadonlySet<string>;
    favorites: ReadonlyMap<string, number>;
    isLoggedIn: boolean;
    favoriteDisabled: boolean;
    /** Kept by the caller, so the sheet reopens on the category the trader left it on. */
    category: PerpsMarketCategory;
    onCategoryChange: (category: PerpsMarketCategory) => void;
    onSelect: (coin: string) => void;
    onToggleFavorite: (coin: string) => void;
}

const FAVORITES_CATEGORY = 'favorites';
const MARKET_SKELETON_KEYS = ['m0', 'm1', 'm2', 'm3', 'm4', 'm5'] as const;

function getMarketKey(_: number, market: PerpsMarketCellItem) {
    return market.coin;
}

/** The phone's one way to switch markets: search, categories and the full list in a bottom sheet. */
export const PerpsMarketSheet = memo(function PerpsMarketSheet({
    markets,
    selectedCoin,
    isLoading,
    hotCoins,
    favorites,
    isLoggedIn,
    favoriteDisabled,
    category,
    onCategoryChange,
    onSelect,
    onToggleFavorite,
}: Props) {
    const [query, setQuery] = useState('');
    // Highest 24h volume first, like the desktop list.
    const [sort, setSort] = useState<PerpsMarketSort>({ key: 'volume', descending: true });
    const normalizedQuery = query.trim().toLowerCase();
    const isSearching = Boolean(normalizedQuery);
    const marketListRef = useRef<VirtuosoHandle>(null);
    const { categories, tokenCategories } = usePerpsMarketCategories(hotCoins);

    const tabs = useMemo(
        () => [
            { label: t`Favorites`, value: FAVORITES_CATEGORY, isIcon: true },
            ...categories.map((item) => ({ ...item, isIcon: false })),
        ],
        [categories],
    );

    useEffect(() => {
        if (tabs.some(({ value }) => value === category)) return;
        onCategoryChange('all');
    }, [category, onCategoryChange, tabs]);

    const selectCategory = useCallback(
        (value: PerpsMarketCategory, active: boolean, event: MouseEvent<HTMLButtonElement>) => {
            if (!active || isSearching) {
                setQuery('');
                onCategoryChange(value);
                return;
            }
            handleTabReselect(event, () => marketListRef.current?.scrollToIndex(0));
        },
        [isSearching, onCategoryChange],
    );

    const handleSort = useCallback((key: PerpsMarketSortKey) => {
        setSort((current) => ({ key, descending: current.key === key ? !current.descending : true }));
        marketListRef.current?.scrollToIndex(0);
    }, []);

    const orderedMarkets = useMemo(() => {
        const filtered = filterAndOrderPerpsMarkets(
            markets.map((market) => {
                const name = toRawPerpsMarketName(market.coin).toLowerCase();
                return {
                    ...market,
                    favorite: favorites.has(name),
                    favoritedAt: favorites.get(name),
                    categories: hotCoins?.has(name)
                        ? [...(tokenCategories.get(name) ?? []), HOT_CATEGORY]
                        : tokenCategories.get(name),
                    // A search looks through every market, like the desktop header's.
                    isBackendListed: isSearching || tokenCategories.has(name),
                };
            }),
            query,
            isSearching ? 'all' : category,
        );
        const sorted = sortPerpsMarkets(filtered, sort);
        if (!isSearching) return sorted;
        // Enter opens the first result, so the coin typed in full leads whatever its volume.
        const isExact = ({ coin }: { coin: string }) => toPerpsCoinDisplayName(coin).toLowerCase() === normalizedQuery;
        return [...sorted.filter(isExact), ...sorted.filter((market) => !isExact(market))];
    }, [category, favorites, hotCoins, isSearching, markets, normalizedQuery, query, sort, tokenCategories]);

    const handleSearchKeyDown = useCallback(
        (event: KeyboardEvent<HTMLInputElement>) => {
            if (event.key !== 'Enter' || event.nativeEvent.isComposing) return;
            event.preventDefault();
            const [first] = orderedMarkets;
            if (isSearching && first) onSelect(first.coin);
        },
        [isSearching, onSelect, orderedMarkets],
    );

    const renderMarketRow = useCallback(
        (_: number, market: (typeof orderedMarkets)[number]) => (
            <PerpsMarketListCell
                coin={market.coin}
                maxLeverage={market.maxLeverage}
                szDecimals={market.szDecimals}
                lastPrice={market.lastPrice}
                priceChangeRatio={market.priceChangeRatio}
                volume={market.volume}
                favorite={market.favorite}
                selected={market.coin === selectedCoin}
                favoriteDisabled={favoriteDisabled}
                onSelect={onSelect}
                onToggleFavorite={onToggleFavorite}
            />
        ),
        [favoriteDisabled, onSelect, onToggleFavorite, selectedCoin],
    );

    return (
        <div className={styles.mobileMarketSheetContent}>
            <div className="px-3">
                <div className="flex h-11 w-full items-center rounded-xl border border-line bg-lightBg px-3 text-second transition-colors focus-within:border-highlight">
                    <SearchIcon className="size-4 shrink-0 text-third" />
                    <SearchInput
                        aria-label={t`Search Perps markets`}
                        placeholder={t`Search Perps markets...`}
                        value={query}
                        enterKeyHint="search"
                        autoCapitalize="none"
                        autoCorrect="off"
                        className="min-w-0 flex-1 px-3 text-main"
                        onChange={(event) => setQuery(event.currentTarget.value)}
                        onKeyDown={handleSearchKeyDown}
                        onClear={() => setQuery('')}
                    />
                </div>
            </div>
            <div
                role="tablist"
                aria-label={t`Market categories`}
                className="no-scrollbar flex shrink-0 items-center gap-1 overflow-x-auto pr-3 pt-1"
            >
                {tabs.map(({ value, label, isIcon }) => {
                    const active = value === (isSearching ? 'all' : category);
                    return (
                        <button
                            key={value}
                            type="button"
                            role="tab"
                            aria-selected={active}
                            aria-label={isIcon ? label : undefined}
                            className={cn(
                                'flex h-11 min-w-11 shrink-0 items-center justify-center text-[13px] font-semibold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-highlight',
                                active ? 'text-main' : 'text-third',
                            )}
                            onClick={(event) => selectCategory(value, active, event)}
                        >
                            <span className={cn('flex h-8 items-center rounded-lg px-2.5', { 'bg-lightBg': active })}>
                                {isIcon ? (
                                    <StarIcon
                                        variant={active ? 'filled' : 'outline'}
                                        className={cn('size-4', active ? 'text-warn' : undefined)}
                                    />
                                ) : (
                                    label
                                )}
                            </span>
                        </button>
                    );
                })}
            </div>
            <div className="flex shrink-0 items-center justify-between border-b border-line px-3">
                <PerpsMarketSortHeader sortKey="volume" sort={sort} className="h-10" onSort={handleSort}>
                    <Trans>Market / Vol</Trans>
                </PerpsMarketSortHeader>
                <PerpsMarketSortHeader
                    sortKey="change"
                    sort={sort}
                    className="h-10 flex-row-reverse"
                    onSort={handleSort}
                >
                    <Trans>Price / 24h</Trans>
                </PerpsMarketSortHeader>
            </div>
            <div className="flex min-h-0 flex-1 flex-col">
                {!isSearching && category === FAVORITES_CATEGORY && !isLoggedIn ? (
                    <NoResultsFallback
                        size="sm"
                        fill
                        message={<Trans>Sign in to view favorite markets</Trans>}
                        action={
                            <ActionButton size="sm" onClick={() => openLoginModal()}>
                                <Trans>Sign in</Trans>
                            </ActionButton>
                        }
                    />
                ) : orderedMarkets.length ? (
                    <VirtualList
                        virtuosoRef={marketListRef}
                        role="listbox"
                        className="no-scrollbar min-h-0 flex-1 overscroll-contain"
                        data={orderedMarkets}
                        fixedItemHeight={PERPS_MARKET_CELL_HEIGHT}
                        increaseViewportBy={PERPS_MARKET_CELL_HEIGHT * 4}
                        computeItemKey={getMarketKey}
                        itemContent={renderMarketRow}
                    />
                ) : isLoading ? (
                    <div role="status" aria-label={t`Loading markets`} className="flex flex-col gap-1.5 p-2">
                        {MARKET_SKELETON_KEYS.map((key) => (
                            <Skeleton key={key} className="h-12 w-full rounded-lg" />
                        ))}
                    </div>
                ) : (
                    <NoResultsFallback
                        size="sm"
                        fill
                        message={
                            !isSearching && category === FAVORITES_CATEGORY ? (
                                <Trans>No favorite markets yet</Trans>
                            ) : (
                                <Trans>No markets found</Trans>
                            )
                        }
                    />
                )}
            </div>
        </div>
    );
});

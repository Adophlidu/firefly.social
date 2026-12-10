'use client';

import { CheckIcon } from '@dimensiondev/icons/CheckIcon';
import { ChevronDownIcon } from '@dimensiondev/icons/ChevronDownIcon';
import { StarIcon } from '@dimensiondev/icons/StarIcon';
import { ActionButton } from '@dimensiondev/ui/ActionButton';
import { MenuButton } from '@dimensiondev/ui/MenuButton';
import { MenuGroup } from '@dimensiondev/ui/MenuGroup';
import { MoreActionMenu } from '@dimensiondev/ui/MoreActionMenu';
import { NoResultsFallback } from '@dimensiondev/ui/NoResultsFallback';
import { Skeleton } from '@dimensiondev/ui/Skeleton';
import { getUnderlineTabClassName } from '@dimensiondev/ui/UnderlineTabs';
import { VirtualList } from '@dimensiondev/ui/VirtualList';
import { cn } from '@dimensiondev/utils/cn';
import { handleTabReselect } from '@dimensiondev/utils/scrollTabListToTop';
import { MenuButton as HeadlessMenuButton, MenuItem } from '@headlessui/react';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { memo, type MouseEvent, type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { VirtuosoHandle } from 'react-virtuoso';

import { HOT_CATEGORY, usePerpsMarketCategories } from '#/components/Perps/hooks/usePerpsMarketCategories.js';
import {
    filterAndOrderPerpsMarkets,
    type PerpsMarketCategory,
    type PerpsMarketSort,
    type PerpsMarketSortKey,
    sortPerpsMarkets,
    toRawPerpsMarketName,
} from '#/components/Perps/marketSelection.js';
import { PerpsCompactLeaderboard } from '#/components/Perps/PerpsCompactLeaderboard.js';
import type { PerpsInfoTab } from '#/components/Perps/perpsLayoutPreferences.js';
import { PerpsLiveTradesPanel } from '#/components/Perps/PerpsLiveTradesPanel.js';
import {
    PERPS_MARKET_CELL_HEIGHT,
    type PerpsMarketCellItem,
    PerpsMarketListCell,
} from '#/components/Perps/PerpsMarketListCell.js';
import { PerpsTakes } from '#/components/Perps/PerpsTakes.js';
import { TakesFilterButton } from '#/components/Takes/TakesFilterButton.js';
import { FEATURE_FLAGS } from '#/constants/featureFlags.js';
import { openLoginModal } from '#/controllers/openLoginModal.js';

interface Props {
    activeTab: PerpsInfoTab;
    onTabChange: (tab: PerpsInfoTab) => void;
    markets: PerpsMarketCellItem[];
    selectedCoin: string;
    rawCoin: string;
    szDecimals?: number;
    hotCoins?: ReadonlySet<string>;
    isMarketsLoading?: boolean;
    favorites: ReadonlyMap<string, number>;
    isLoggedIn: boolean;
    favoriteDisabled: boolean;
    onSelectMarket: (coin: string) => void;
    onToggleFavorite: (coin: string) => void;
}

// Categories shown as chips; every other backend category goes under "More". Stocks is promoted
// so non-crypto markets are one click away instead of hidden in the menu.
const PRIMARY_CATEGORIES: ReadonlySet<string> = new Set(['all', HOT_CATEGORY, 'crypto', 'stocks']);

const MARKET_SKELETON_KEYS = ['m0', 'm1', 'm2', 'm3', 'm4', 'm5', 'm6', 'm7'] as const;

function getMarketKey(_: number, market: PerpsMarketCellItem) {
    return market.coin;
}

interface SortHeaderProps {
    sortKey: PerpsMarketSortKey;
    sort: PerpsMarketSort;
    className?: string;
    children: ReactNode;
    onSort: (key: PerpsMarketSortKey) => void;
}

/** A column header of the market list; the arrow shows on the column the list is ordered by. */
const SortHeader = memo(function SortHeader({ sortKey, sort, className, children, onSort }: SortHeaderProps) {
    const active = sort.key === sortKey;
    return (
        <button
            type="button"
            aria-pressed={active}
            className={cn(
                'flex items-center gap-0.5 rounded text-xs leading-4 outline-none transition-colors hover:text-main focus-visible:ring-2 focus-visible:ring-highlight',
                active ? 'font-semibold text-main' : 'text-second',
                className,
            )}
            onClick={() => onSort(sortKey)}
        >
            {children}
            <ChevronDownIcon
                aria-hidden
                className={cn('size-3 shrink-0', {
                    invisible: !active,
                    'rotate-180': active && !sort.descending,
                })}
            />
        </button>
    );
});

export const PerpsInfoPanel = memo(function PerpsInfoPanel({
    activeTab,
    onTabChange,
    markets,
    selectedCoin,
    rawCoin,
    szDecimals,
    hotCoins,
    isMarketsLoading = false,
    favorites,
    isLoggedIn,
    favoriteDisabled,
    onSelectMarket,
    onToggleFavorite,
}: Props) {
    const [category, setCategory] = useState<PerpsMarketCategory>('all');
    // Highest 24h volume first: the liquid markets a trader looks for lead the list.
    const [sort, setSort] = useState<PerpsMarketSort>({ key: 'volume', descending: true });
    const [takesScrollParent, setTakesScrollParent] = useState<HTMLDivElement | null>(null);
    const marketListRef = useRef<VirtuosoHandle>(null);
    const favoriteListRef = useRef<VirtuosoHandle>(null);
    const { categories, tokenCategories } = usePerpsMarketCategories(hotCoins);

    useEffect(() => {
        if (categories.some(({ value }) => value === category)) return;
        setCategory('all');
    }, [categories, category]);

    const enrichedMarkets = useMemo(
        () =>
            markets.map((market) => {
                const name = toRawPerpsMarketName(market.coin).toLowerCase();
                return {
                    ...market,
                    favorite: favorites.has(name),
                    favoritedAt: favorites.get(name),
                    categories: hotCoins?.has(name)
                        ? [...(tokenCategories.get(name) ?? []), HOT_CATEGORY]
                        : tokenCategories.get(name),
                    isBackendListed: tokenCategories.has(name),
                };
            }),
        [favorites, hotCoins, markets, tokenCategories],
    );

    const categoryMarkets = useMemo(
        () => sortPerpsMarkets(filterAndOrderPerpsMarkets(enrichedMarkets, '', category), sort),
        [category, enrichedMarkets, sort],
    );

    const handleSort = useCallback((key: PerpsMarketSortKey) => {
        setSort((current) => ({ key, descending: current.key === key ? !current.descending : true }));
        marketListRef.current?.scrollToIndex(0);
    }, []);

    const favoriteMarkets = useMemo(
        () => filterAndOrderPerpsMarkets(enrichedMarkets, '', 'favorites'),
        [enrichedMarkets],
    );

    const selectCategory = useCallback(
        (value: PerpsMarketCategory, active: boolean, event: MouseEvent<HTMLButtonElement>) => {
            if (!active) {
                setCategory(value);
                return;
            }
            handleTabReselect(event, () => marketListRef.current?.scrollToIndex(0));
        },
        [],
    );

    const renderMarketRow = useCallback(
        (_: number, market: (typeof enrichedMarkets)[number]) => (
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
                onSelect={onSelectMarket}
                onToggleFavorite={onToggleFavorite}
            />
        ),
        [favoriteDisabled, onSelectMarket, onToggleFavorite, selectedCoin],
    );

    const { primaryCategories, moreCategories, selectedMoreCategory } = useMemo(() => {
        const primary = categories.filter(({ value }) => PRIMARY_CATEGORIES.has(value));
        const more = categories.filter(({ value }) => !PRIMARY_CATEGORIES.has(value));
        return {
            primaryCategories: primary,
            moreCategories: more,
            selectedMoreCategory: more.find(({ value }) => value === category),
        };
    }, [categories, category]);

    const tabs = useMemo(
        () => [
            { id: 'favorites' as const, label: t`Favorites`, isIcon: true },
            { id: 'markets' as const, label: t`Perps`, isIcon: false },
            { id: 'trades' as const, label: t`Trades`, isIcon: false },
            ...(FEATURE_FLAGS.takes ? [{ id: 'takes' as const, label: t`Takes`, isIcon: false }] : []),
            { id: 'leaderboard' as const, label: t`Leaderboard`, isIcon: false },
        ],
        [],
    );

    return (
        <aside aria-label={t`Perps market information`} className="flex size-full min-h-0 flex-col bg-primaryBottom">
            <div
                role="tablist"
                aria-label={t`Information panels`}
                className="no-scrollbar flex h-14 shrink-0 items-stretch overflow-x-auto border-b border-line px-1"
            >
                {tabs.map((tab) => {
                    const active = activeTab === tab.id;
                    return (
                        <button
                            key={tab.id}
                            type="button"
                            role="tab"
                            aria-selected={active}
                            aria-label={tab.isIcon ? tab.label : undefined}
                            className={cn(
                                // The same underline tab as the account panel below the chart.
                                getUnderlineTabClassName({ active, branded: false, size: 'md' }),
                                'h-14 justify-center px-1.5 text-[13px] font-semibold',
                                // The star keeps its width; the text tabs share the rest of the strip.
                                tab.isIcon ? 'w-9' : 'flex-auto',
                                { 'text-second': !active },
                            )}
                            onClick={() => onTabChange(tab.id)}
                        >
                            {tab.isIcon ? (
                                <StarIcon
                                    variant={active ? 'filled' : 'outline'}
                                    className={cn('size-4', active ? 'text-warn' : undefined)}
                                />
                            ) : (
                                tab.label
                            )}
                        </button>
                    );
                })}
            </div>

            {activeTab === 'favorites' ? (
                <div className="flex min-h-0 flex-1 flex-col">
                    {!isLoggedIn ? (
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
                    ) : favoriteMarkets.length ? (
                        <VirtualList
                            virtuosoRef={favoriteListRef}
                            role="listbox"
                            aria-label={t`Favorite markets`}
                            className="no-scrollbar min-h-0 flex-1"
                            data={favoriteMarkets}
                            fixedItemHeight={PERPS_MARKET_CELL_HEIGHT}
                            increaseViewportBy={PERPS_MARKET_CELL_HEIGHT * 4}
                            computeItemKey={getMarketKey}
                            itemContent={renderMarketRow}
                        />
                    ) : isMarketsLoading ? (
                        <div className="flex flex-col gap-1.5 p-2">
                            {MARKET_SKELETON_KEYS.map((key) => (
                                <Skeleton key={key} className="h-9 w-full rounded-md" />
                            ))}
                        </div>
                    ) : (
                        <NoResultsFallback size="sm" fill message={<Trans>No favorite markets yet</Trans>} />
                    )}
                </div>
            ) : null}

            {activeTab === 'markets' ? (
                <div className="flex min-h-0 flex-1 flex-col">
                    <div
                        role="tablist"
                        aria-label={t`Market categories`}
                        className="flex shrink-0 items-center gap-1 px-2 pb-1 pt-2"
                    >
                        {primaryCategories.map(({ value, label }) => {
                            const active = category === value;
                            return (
                                <button
                                    key={value}
                                    type="button"
                                    role="tab"
                                    aria-selected={active}
                                    className={cn(
                                        'shrink-0 rounded-md px-2 py-1 text-xs font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-highlight',
                                        active ? 'bg-lightBg font-semibold text-main' : 'text-second hover:text-main',
                                    )}
                                    onClick={(event) => selectCategory(value, active, event)}
                                >
                                    {label}
                                </button>
                            );
                        })}
                        {moreCategories.length ? (
                            <MoreActionMenu
                                className="min-w-0"
                                menuButton={
                                    <HeadlessMenuButton
                                        className={cn(
                                            'flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-highlight',
                                            selectedMoreCategory
                                                ? 'bg-lightBg font-semibold text-main'
                                                : 'text-second hover:text-main',
                                        )}
                                    >
                                        <span className="max-w-[76px] truncate">
                                            {selectedMoreCategory?.label ?? t`More`}
                                        </span>
                                        <ChevronDownIcon className="size-3 shrink-0" />
                                    </HeadlessMenuButton>
                                }
                            >
                                <MenuGroup className="z-menu max-h-64 overflow-y-auto">
                                    {moreCategories.map(({ value, label }) => (
                                        <MenuItem key={value}>
                                            <MenuButton className="min-w-[140px]" onClick={() => setCategory(value)}>
                                                <span className="text-sm font-medium text-main">{label}</span>
                                                {category === value ? (
                                                    <CheckIcon
                                                        width={16}
                                                        height={16}
                                                        className="!ml-auto text-highlight"
                                                    />
                                                ) : null}
                                            </MenuButton>
                                        </MenuItem>
                                    ))}
                                </MenuGroup>
                            </MoreActionMenu>
                        ) : null}
                    </div>
                    <div className="flex h-7 shrink-0 items-center justify-between border-b border-line px-3">
                        <SortHeader sortKey="volume" sort={sort} onSort={handleSort}>
                            <Trans>Market / Vol</Trans>
                        </SortHeader>
                        <SortHeader sortKey="change" sort={sort} className="flex-row-reverse" onSort={handleSort}>
                            <Trans>Price / 24h</Trans>
                        </SortHeader>
                    </div>
                    <div className="flex min-h-0 flex-1 flex-col">
                        {categoryMarkets.length ? (
                            <VirtualList
                                virtuosoRef={marketListRef}
                                role="listbox"
                                aria-label={t`Perps markets`}
                                className="no-scrollbar min-h-0 flex-1"
                                data={categoryMarkets}
                                fixedItemHeight={PERPS_MARKET_CELL_HEIGHT}
                                increaseViewportBy={PERPS_MARKET_CELL_HEIGHT * 4}
                                computeItemKey={getMarketKey}
                                itemContent={renderMarketRow}
                            />
                        ) : isMarketsLoading ? (
                            <div role="status" aria-label={t`Loading markets`} className="flex flex-col gap-1.5 p-2">
                                {MARKET_SKELETON_KEYS.map((key) => (
                                    <Skeleton key={key} className="h-9 w-full rounded-md" />
                                ))}
                            </div>
                        ) : (
                            <NoResultsFallback size="sm" fill message={<Trans>No markets found</Trans>} />
                        )}
                    </div>
                </div>
            ) : null}

            {activeTab === 'trades' ? (
                <div className="no-scrollbar min-h-0 flex-1 overflow-y-auto">
                    <PerpsLiveTradesPanel coin={rawCoin} szDecimals={szDecimals} enabled />
                </div>
            ) : null}

            {activeTab === 'takes' && FEATURE_FLAGS.takes ? (
                <div className="flex min-h-0 flex-1 flex-col">
                    <div className="flex h-9 shrink-0 items-center justify-between border-b border-line px-3">
                        <span className="text-xs font-semibold text-second">
                            <Trans>Market Takes</Trans>
                        </span>
                        <TakesFilterButton surface="perps" />
                    </div>
                    <div ref={setTakesScrollParent} className="no-scrollbar min-h-0 flex-1 overflow-y-auto">
                        <PerpsTakes coin={rawCoin} scrollParent={takesScrollParent} density="compact" />
                    </div>
                </div>
            ) : null}

            {activeTab === 'leaderboard' ? <PerpsCompactLeaderboard /> : null}
        </aside>
    );
});

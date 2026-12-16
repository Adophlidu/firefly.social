'use client';

import '@dimensiondev/ui/Tooltip.css';

import { useIsMedium } from '@dimensiondev/hooks/useMediaQuery';
import { ChevronDownIcon } from '@dimensiondev/icons/ChevronDownIcon';
import { StarIcon } from '@dimensiondev/icons/StarIcon';
import { ActionButton } from '@dimensiondev/ui/ActionButton';
import { Badge } from '@dimensiondev/ui/Badge';
import { CloseButton } from '@dimensiondev/ui/CloseButton';
import { EntityHoverCard } from '@dimensiondev/ui/EntityHoverCard';
import { NoResultsFallback } from '@dimensiondev/ui/NoResultsFallback';
import { PerpsCoinIcon } from '@dimensiondev/ui/PerpsCoinIcon';
import { PerpsPinButton } from '@dimensiondev/ui/PerpsPinButton';
import { Skeleton } from '@dimensiondev/ui/Skeleton';
import { VirtualList } from '@dimensiondev/ui/VirtualList';
import { cn } from '@dimensiondev/utils/cn';
import { handleTabReselect } from '@dimensiondev/utils/scrollTabListToTop';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { memo, type MouseEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { VirtuosoHandle } from 'react-virtuoso';

import { FilterPopover } from '#/components/FilterPopover.js';
import { HOT_CATEGORY, usePerpsMarketCategories } from '#/components/Perps/hooks/usePerpsMarketCategories.js';
import {
    filterAndOrderPerpsMarkets,
    type PerpsMarketCategory,
    toPerpsCoinDisplayName,
    toRawPerpsMarketName,
} from '#/components/Perps/marketSelection.js';
import {
    PERPS_MARKET_CELL_HEIGHT,
    type PerpsMarketCellItem,
    PerpsMarketListCell,
} from '#/components/Perps/PerpsMarketListCell.js';
import styles from '#/components/Perps/PerpsResponsive.module.css';
import { openLoginModal } from '#/controllers/openLoginModal.js';

interface Props {
    markets: PerpsMarketCellItem[];
    selectedCoin: string;
    leverage?: string;
    isLoading?: boolean;
    description?: string;
    hotCoins?: ReadonlySet<string>;
    favorites: ReadonlyMap<string, number>;
    selectedFavorite: boolean;
    isLoggedIn: boolean;
    favoriteDisabled: boolean;
    onSelect: (coin: string) => void;
    onToggleFavorite: (coin: string) => void;
}

const FAVORITES_CATEGORY = 'favorites';
const MARKET_SKELETON_KEYS = ['m0', 'm1', 'm2', 'm3', 'm4', 'm5'] as const;

function getMarketKey(_: number, market: PerpsMarketCellItem) {
    return market.coin;
}

export const PerpsMarketSelector = memo(function PerpsMarketSelector({
    markets,
    selectedCoin,
    leverage,
    isLoading,
    description,
    hotCoins,
    favorites,
    selectedFavorite,
    isLoggedIn,
    favoriteDisabled,
    onSelect,
    onToggleFavorite,
}: Props) {
    const isMobile = useIsMedium('max');
    const selectedCoinDisplayName = toPerpsCoinDisplayName(selectedCoin);
    const [category, setCategory] = useState<PerpsMarketCategory>('all');
    const { categories, tokenCategories } = usePerpsMarketCategories(hotCoins);

    const mobileCategories = useMemo(
        () => [
            { label: t`Favorites`, value: FAVORITES_CATEGORY, isIcon: true },
            ...categories.map((c) => ({ ...c, isIcon: false })),
        ],
        [categories],
    );

    useEffect(() => {
        if (mobileCategories.some(({ value }) => value === category)) return;
        setCategory('all');
    }, [category, mobileCategories]);

    const closeRef = useRef<() => void>(undefined);
    const marketListRef = useRef<VirtuosoHandle>(null);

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

    const selectMarket = useCallback(
        (coin: string) => {
            onSelect(coin);
            closeRef.current?.();
        },
        [onSelect],
    );

    const orderedMarkets = useMemo(
        () =>
            filterAndOrderPerpsMarkets(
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
                '',
                category,
            ),
        [category, favorites, hotCoins, markets, tokenCategories],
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
                onSelect={selectMarket}
                onToggleFavorite={onToggleFavorite}
            />
        ),
        [favoriteDisabled, onToggleFavorite, selectMarket, selectedCoin],
    );

    const marketIcon = (
        <PerpsCoinIcon
            aria-hidden
            className="shrink-0"
            coin={selectedCoin}
            name={selectedCoinDisplayName}
            size={isMobile ? 28 : 28}
        />
    );

    const marketIconWithDescription =
        description && !isMobile ? (
            <EntityHoverCard
                maxWidth={360}
                content={
                    <div className="max-h-60 w-[360px] max-w-[calc(100vw-24px)] overflow-y-auto rounded-xl border border-line bg-primaryBottom p-4 text-main shadow-popover dark:shadow-none">
                        <h2 className="text-base font-bold leading-6">{selectedCoinDisplayName}</h2>
                        <p dir="auto" className="mt-2 text-sm leading-[22px] text-second">
                            {description}
                        </p>
                        <div className="mt-3 flex items-center gap-1 text-xs leading-4 text-third">
                            <Trans>Data source</Trans>
                            <a
                                href="https://hyperliquid.xyz"
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-highlight hover:underline focus-visible:rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-highlight"
                            >
                                Hyperliquid
                            </a>
                        </div>
                    </div>
                }
            >
                <span className="inline-flex shrink-0">{marketIcon}</span>
            </EntityHoverCard>
        ) : (
            marketIcon
        );

    const starButton = (
        <PerpsPinButton
            variant="star"
            pinned={selectedFavorite}
            label={
                selectedFavorite
                    ? t`Remove ${selectedCoinDisplayName} from favorites`
                    : t`Add ${selectedCoinDisplayName} to favorites`
            }
            className={cn(styles.marketFavorite, 'size-5')}
            disabled={favoriteDisabled}
            onClick={() => onToggleFavorite(selectedCoin)}
        />
    );

    if (!isMobile) {
        return (
            <div className={cn(styles.marketSelector, 'flex min-w-0 items-center gap-2')}>
                {marketIconWithDescription}
                <span
                    data-testid="perps-selected-market"
                    className={cn(styles.marketName, 'min-w-0 truncate font-bold text-main')}
                >
                    {selectedCoinDisplayName}
                </span>
                {isLoading ? (
                    <Skeleton className="h-5 w-10 shrink-0" />
                ) : (
                    <Badge className={styles.marketLeverage}>{leverage ?? '--'}</Badge>
                )}
                {starButton}
            </div>
        );
    }

    return (
        <div className={cn(styles.marketSelector, 'relative min-w-0')}>
            <div className={cn(styles.marketSelectorRow, 'flex min-w-0 items-center gap-1.5')}>
                <FilterPopover
                    className="min-w-0"
                    panelChrome={false}
                    sheetProps={{
                        enableOverflow: false,
                        fillHeight: true,
                        dialogPanelClassName: cn(
                            styles.mobileMarketSheet,
                            'inset-x-0 bottom-0 mx-0 max-w-none justify-start rounded-b-none p-0',
                        ),
                    }}
                    buttonProps={{
                        'aria-label': t`Select market`,
                        className: cn(
                            styles.marketSelectorTrigger,
                            'flex min-h-[40px] min-w-0 items-center gap-2 text-left outline-none hover:opacity-80 focus-visible:rounded focus-visible:ring-2 focus-visible:ring-highlight',
                        ),
                    }}
                    // eslint-disable-next-line react/no-unstable-nested-components -- render prop, not a component
                    button={({ open }) => (
                        <>
                            {marketIcon}
                            <span className="flex min-w-0 items-center gap-1.5">
                                <span
                                    data-testid="perps-selected-market"
                                    className={cn(styles.marketName, 'min-w-0 truncate font-bold text-main')}
                                >
                                    {selectedCoinDisplayName}
                                </span>
                                {isLoading ? (
                                    <Skeleton className="h-5 w-10 shrink-0" />
                                ) : (
                                    <Badge size="sm">{leverage ?? '--'}</Badge>
                                )}
                                <ChevronDownIcon
                                    className={cn('size-4 shrink-0 text-second transition-transform', {
                                        'rotate-180': open,
                                    })}
                                />
                            </span>
                        </>
                    )}
                    panelProps={{ anchor: 'bottom start' }}
                >
                    {({ close }) => {
                        closeRef.current = close;
                        return (
                            <>
                                <div className="flex h-14 shrink-0 items-center justify-between border-b border-line px-4">
                                    <h2 className="text-lg font-bold text-main">
                                        <Trans>Select Market</Trans>
                                    </h2>
                                    <CloseButton
                                        shape="circle"
                                        className="bg-lightBg hover:bg-line active:bg-line"
                                        onClick={close}
                                    />
                                </div>
                                <div className={styles.mobileMarketSheetContent}>
                                    <div
                                        role="tablist"
                                        aria-label={t`Market categories`}
                                        className="no-scrollbar flex shrink-0 items-center gap-1 overflow-x-auto border-b border-line py-2"
                                    >
                                        {mobileCategories.map(({ value, label, isIcon }) => {
                                            const active = category === value;
                                            return (
                                                <button
                                                    key={value}
                                                    type="button"
                                                    role="tab"
                                                    aria-selected={active}
                                                    aria-label={isIcon ? label : undefined}
                                                    className={cn(
                                                        'flex shrink-0 items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-highlight',
                                                        active ? 'bg-lightBg text-main' : 'text-third hover:text-main',
                                                    )}
                                                    onClick={(event) => selectCategory(value, active, event)}
                                                >
                                                    {isIcon ? (
                                                        <StarIcon
                                                            variant={active ? 'filled' : 'outline'}
                                                            className={cn('size-4', active ? 'text-warn' : undefined)}
                                                        />
                                                    ) : (
                                                        label
                                                    )}
                                                </button>
                                            );
                                        })}
                                    </div>
                                    <div className="flex min-h-0 flex-1 flex-col py-1.5">
                                        {category === FAVORITES_CATEGORY && !isLoggedIn ? (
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
                                                className="no-scrollbar min-h-0 flex-1"
                                                data={orderedMarkets}
                                                fixedItemHeight={PERPS_MARKET_CELL_HEIGHT}
                                                increaseViewportBy={PERPS_MARKET_CELL_HEIGHT * 4}
                                                computeItemKey={getMarketKey}
                                                itemContent={renderMarketRow}
                                            />
                                        ) : isLoading ? (
                                            <div
                                                role="status"
                                                aria-label={t`Loading markets`}
                                                className="flex flex-col gap-1.5 p-2"
                                            >
                                                {MARKET_SKELETON_KEYS.map((key) => (
                                                    <Skeleton key={key} className="h-12 w-full rounded-lg" />
                                                ))}
                                            </div>
                                        ) : (
                                            <NoResultsFallback
                                                size="sm"
                                                fill
                                                message={
                                                    category === FAVORITES_CATEGORY ? (
                                                        <Trans>No favorite markets yet</Trans>
                                                    ) : (
                                                        <Trans>No markets found</Trans>
                                                    )
                                                }
                                            />
                                        )}
                                    </div>
                                </div>
                            </>
                        );
                    }}
                </FilterPopover>
                {starButton}
            </div>
        </div>
    );
});

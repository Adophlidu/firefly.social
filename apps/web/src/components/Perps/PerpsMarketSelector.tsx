'use client';

import '@dimensiondev/ui/Tooltip.css';

import { useIsMedium } from '@dimensiondev/hooks/useMediaQuery';
import { ChevronDownIcon } from '@dimensiondev/icons/ChevronDownIcon';
import { Badge } from '@dimensiondev/ui/Badge';
import { CloseButton } from '@dimensiondev/ui/CloseButton';
import { EntityHoverCard } from '@dimensiondev/ui/EntityHoverCard';
import { PerpsCoinIcon } from '@dimensiondev/ui/PerpsCoinIcon';
import { PerpsPinButton } from '@dimensiondev/ui/PerpsPinButton';
import { Skeleton } from '@dimensiondev/ui/Skeleton';
import { cn } from '@dimensiondev/utils/cn';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { memo, type ReactNode, useCallback, useRef, useState } from 'react';

import { FilterPopover } from '#/components/FilterPopover.js';
import { useCloseOnBack } from '#/components/Perps/hooks/useCloseOnBack.js';
import { type PerpsMarketCategory, toPerpsCoinDisplayName } from '#/components/Perps/marketSelection.js';
import type { PerpsMarketCellItem } from '#/components/Perps/PerpsMarketListCell.js';
import { PerpsMarketSheet } from '#/components/Perps/PerpsMarketSheet.js';
import styles from '#/components/Perps/PerpsResponsive.module.css';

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
    /** Replaces the current history entry: the sheet added one for Back to close it. */
    onSelect: (coin: string) => void;
    onToggleFavorite: (coin: string) => void;
    /** Second line under the name in the phone's trigger, e.g. the 24h volume. */
    caption?: ReactNode;
}

// Picking a market opens another route and remounts the page, so component state would not survive it.
let lastCategory: PerpsMarketCategory = 'all';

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
    caption,
}: Props) {
    const isMobile = useIsMedium('max');
    const selectedCoinDisplayName = toPerpsCoinDisplayName(selectedCoin);
    const [category, setCategory] = useState<PerpsMarketCategory>(lastCategory);
    const closeRef = useRef<() => void>(undefined);
    const changeCategory = useCallback((next: PerpsMarketCategory) => {
        lastCategory = next;
        setCategory(next);
    }, []);

    const closeSheet = useCallback(() => closeRef.current?.(), []);
    const { handleOpenChange, releaseEntry } = useCloseOnBack(closeSheet);

    const selectMarket = useCallback(
        (coin: string) => {
            releaseEntry();
            onSelect(coin);
            closeRef.current?.();
        },
        [onSelect, releaseEntry],
    );

    const marketIcon = (
        <PerpsCoinIcon
            aria-hidden
            className="shrink-0"
            coin={selectedCoin}
            name={selectedCoinDisplayName}
            size={isMobile ? 32 : 28}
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
                    onSheetOpenChange={handleOpenChange}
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
                            <span className="flex min-w-0 flex-col">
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
                                {caption ? (
                                    <span className="truncate text-xs tabular-nums leading-4 text-second">
                                        {caption}
                                    </span>
                                ) : null}
                            </span>
                        </>
                    )}
                    panelProps={{ anchor: 'bottom start' }}
                >
                    {({ close }) => {
                        closeRef.current = close;
                        return (
                            <>
                                <div
                                    data-sheet-drag-handle
                                    className="flex h-14 shrink-0 touch-none items-center justify-between px-3"
                                >
                                    <h2 className="text-lg font-bold text-main">
                                        <Trans>Select Market</Trans>
                                    </h2>
                                    <CloseButton
                                        shape="circle"
                                        className="bg-lightBg hover:bg-line active:bg-line"
                                        onClick={close}
                                    />
                                </div>
                                <PerpsMarketSheet
                                    markets={markets}
                                    selectedCoin={selectedCoin}
                                    isLoading={isLoading}
                                    hotCoins={hotCoins}
                                    favorites={favorites}
                                    isLoggedIn={isLoggedIn}
                                    favoriteDisabled={favoriteDisabled}
                                    category={category}
                                    onCategoryChange={changeCategory}
                                    onSelect={selectMarket}
                                    onToggleFavorite={onToggleFavorite}
                                />
                            </>
                        );
                    }}
                </FilterPopover>
                {starButton}
            </div>
        </div>
    );
});

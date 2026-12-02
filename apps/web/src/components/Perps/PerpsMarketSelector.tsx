'use client';

import '@dimensiondev/ui/Tooltip.css';

import { useIsMedium } from '@dimensiondev/hooks/useMediaQuery';
import { CheckIcon } from '@dimensiondev/icons/CheckIcon';
import { ChevronDownIcon } from '@dimensiondev/icons/ChevronDownIcon';
import { SearchIcon } from '@dimensiondev/icons/SearchIcon';
import {
    decodePerpsFavoriteChanged,
    IframeBridgeMethod,
    iframeBridgeProvider,
    type PerpsFavoriteChanged,
} from '@dimensiondev/iframe-bridge';
import {
    formatPerpsFunding,
    formatPerpsPercent,
    formatPerpsPrice,
    formatPerpsUsd,
} from '@dimensiondev/perps-core/utils';
import { Badge } from '@dimensiondev/ui/Badge';
import { CloseButton } from '@dimensiondev/ui/CloseButton';
import { EntityHoverCard } from '@dimensiondev/ui/EntityHoverCard';
import { MenuButton } from '@dimensiondev/ui/MenuButton';
import { MenuGroup } from '@dimensiondev/ui/MenuGroup';
import { MoreActionMenu } from '@dimensiondev/ui/MoreActionMenu';
import { NoResultsFallback } from '@dimensiondev/ui/NoResultsFallback';
import { PerpsCoinIcon } from '@dimensiondev/ui/PerpsCoinIcon';
import { PerpsPinButton } from '@dimensiondev/ui/PerpsPinButton';
import { Skeleton } from '@dimensiondev/ui/Skeleton';
import { VirtualList } from '@dimensiondev/ui/VirtualList';
import { cn } from '@dimensiondev/utils/cn';
import { handleTabReselect } from '@dimensiondev/utils/scrollTabListToTop';
import {
    Dialog,
    MenuButton as HeadlessMenuButton,
    MenuItem,
    Popover,
    PopoverButton,
    PopoverPanel,
    Transition,
} from '@headlessui/react';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import BigNumber from 'bignumber.js';
import {
    Fragment,
    type KeyboardEvent,
    memo,
    type MouseEvent,
    type ReactNode,
    useCallback,
    useEffect,
    useMemo,
    useRef,
    useState,
} from 'react';
import type { VirtuosoHandle } from 'react-virtuoso';

import {
    filterAndOrderPerpsMarkets,
    type PerpsMarketCategory,
    toPerpsCoinDisplayName,
    toPerpsMarketDisplayName,
    toRawPerpsMarketName,
} from '#/components/Perps/marketSelection.js';
import styles from '#/components/Perps/PerpsResponsive.module.css';
import { FIREFLY_WALLET_IFRAME_ID } from '#/constants/fireflyWallet.js';
import { openLoginModal } from '#/controllers/openLoginModal.js';
import { enqueueMessageFromError } from '#/helpers/enqueueMessage.js';
import { useLocale } from '#/hooks/useLocale.js';
import { getPerpsCategories } from '#/providers/firefly/perps/getPerpsCategories.js';
import { getPerpsTokens } from '#/providers/firefly/perps/getPerpsTokens.js';
import {
    createPerpsFavorite,
    getPerpsFavorites,
    type PerpsFavorite,
    removePerpsFavorite,
} from '#/providers/firefly/perps/perpsFavorites.js';
import { useGlobalState } from '#/store/useGlobalStore.js';
import { useFireflyProfileStore } from '#/store/useProfileStore/useFireflyProfileStore.js';

interface PerpsMarketItem {
    coin: string;
    maxLeverage?: number;
    szDecimals?: number;
    lastPrice?: string;
    priceChange?: string;
    priceChangeRatio?: number;
    fundingRate?: string;
    volume?: string;
    openInterest?: string;
}

interface Props {
    markets: PerpsMarketItem[];
    selectedCoin: string;
    leverage?: string;
    /** Market metadata is still loading: skeleton rows stand in for the market list. */
    isLoading?: boolean;
    description?: string;
    /** Lower-cased raw names of the markets on the hot strip; they fill the Hot category. */
    hotCoins?: ReadonlySet<string>;
    onSelect: (coin: string) => void;
    onSelectedFavoriteChange?: (favorite: boolean) => void;
    /** Rendered right after the market trigger, for actions scoped to the selected market. */
    action?: ReactNode;
}

function formatChange(value: string | undefined, ratio: number | undefined, szDecimals: number | undefined) {
    const change = new BigNumber(value ?? '');
    if (!change.isFinite() || ratio === undefined || szDecimals === undefined) return '--';
    return `${change.gte(0) ? '+' : '-'}${formatPerpsPrice(change.abs(), szDecimals)} / ${formatPerpsPercent(ratio, { signed: true })}`;
}

// Not a backend category: its members come from the hot strip's list.
const HOT_CATEGORY = 'hot';
const MARKET_ROW_HEIGHT = 46;
const MARKET_LIST_MAX_HEIGHT = 294;
const MARKET_SKELETON_KEYS = ['m0', 'm1', 'm2', 'm3', 'm4', 'm5'] as const;

function getMarketKey(_: number, market: PerpsMarketItem) {
    return market.coin;
}

interface MarketRowProps extends PerpsMarketItem {
    favorite: boolean;
    selected: boolean;
    favoriteDisabled: boolean;
    /** The Hot tab lists markets without the pin toggle. */
    hidePin: boolean;
    onSelect: (coin: string) => void;
    onToggleFavorite: (coin: string) => void;
}

// Props are primitives so memo skips rows whose values did not change on a market stream update.
const MarketRow = memo(function MarketRow({
    coin,
    maxLeverage,
    szDecimals,
    lastPrice,
    priceChange,
    priceChangeRatio,
    fundingRate,
    volume,
    openInterest,
    favorite,
    selected,
    favoriteDisabled,
    hidePin,
    onSelect,
    onToggleFavorite,
}: MarketRowProps) {
    const marketDisplayName = toPerpsMarketDisplayName(coin);
    const handleKeyDown = useCallback(
        (event: KeyboardEvent<HTMLDivElement>) => {
            if (event.target !== event.currentTarget) return;
            if (event.key !== 'Enter' && event.key !== ' ') return;
            event.preventDefault();
            onSelect(coin);
        },
        [coin, onSelect],
    );

    return (
        <div
            role="option"
            tabIndex={0}
            aria-selected={selected}
            className={cn(
                styles.marketGrid,
                'grid h-[46px] cursor-pointer items-center gap-2 rounded-lg px-3 text-left text-sm font-medium leading-[18px] outline-none hover:bg-lightBg focus-visible:ring-2 focus-visible:ring-highlight',
            )}
            onClick={() => onSelect(coin)}
            onKeyDown={handleKeyDown}
        >
            <span className="flex min-w-0 items-center gap-1.5">
                {hidePin ? null : (
                    <PerpsPinButton
                        pinned={favorite}
                        label={favorite ? t`Unpin ${marketDisplayName}` : t`Pin ${marketDisplayName}`}
                        className="size-[18px]"
                        disabled={favoriteDisabled}
                        onClick={(event) => {
                            event.stopPropagation();
                            onToggleFavorite(coin);
                        }}
                    />
                )}
                <span className="truncate text-main">{marketDisplayName}</span>
                <Badge tone="success">{maxLeverage ? `${maxLeverage}x` : '--'}</Badge>
            </span>
            <span className="tabular-nums text-main">
                {szDecimals === undefined ? '--' : formatPerpsPrice(lastPrice, szDecimals)}
            </span>
            <span
                className={cn(
                    'tabular-nums',
                    priceChangeRatio === undefined
                        ? 'text-second'
                        : priceChangeRatio >= 0
                          ? 'text-success'
                          : 'text-fail',
                )}
            >
                {formatChange(priceChange, priceChangeRatio, szDecimals)}
            </span>
            <span className="tabular-nums text-main">{formatPerpsFunding(fundingRate)}</span>
            <span className="tabular-nums text-main">
                {formatPerpsUsd(volume, { decimalPlaces: 0, minimumDecimalPlaces: 0 })}
            </span>
            <span className="tabular-nums text-main">
                {formatPerpsUsd(openInterest, { decimalPlaces: 0, minimumDecimalPlaces: 0 })}
            </span>
        </div>
    );
});

export const PerpsMarketSelector = memo(function PerpsMarketSelector({
    markets,
    selectedCoin,
    leverage,
    isLoading,
    description,
    hotCoins,
    onSelect,
    onSelectedFavoriteChange,
    action,
}: Props) {
    const queryClient = useQueryClient();
    const locale = useLocale();
    const isMobile = useIsMedium('max');
    const subscribeToWalletEvents = useGlobalState.use.subscribeToWalletEvents();
    const currentProfileSession = useFireflyProfileStore.use.currentProfileSession();
    const profileId = currentProfileSession?.profileId;
    const selectedMarketDisplayName = toPerpsMarketDisplayName(selectedCoin);
    const selectedCoinDisplayName = toPerpsCoinDisplayName(selectedCoin);
    const [query, setQuery] = useState('');
    const [category, setCategory] = useState<PerpsMarketCategory>('all');
    const categoriesQuery = useQuery({
        queryKey: ['perps', 'categories', locale],
        queryFn: () => getPerpsCategories(locale),
        staleTime: 60 * 60 * 1000,
    });
    const tokensQuery = useQuery({
        queryKey: ['perps', 'category-tokens'],
        queryFn: getPerpsTokens,
        staleTime: 10 * 60 * 1000,
    });
    const favoritesQueryKey = useMemo(() => ['perps', 'favorites', profileId] as const, [profileId]);
    const favoritesQuery = useQuery({
        queryKey: favoritesQueryKey,
        queryFn: () => getPerpsFavorites(200),
        enabled: Boolean(profileId),
        staleTime: 5 * 60 * 1000,
    });
    useEffect(
        () =>
            subscribeToWalletEvents('PERPS_FAVORITE_CHANGED', (data) => {
                const decoded = decodePerpsFavoriteChanged(data);
                if (!decoded.ok) return;
                const { favorite, name } = decoded.value;
                queryClient.setQueryData<PerpsFavorite[]>(favoritesQueryKey, (current = []) =>
                    favorite
                        ? current.some((item) => item.name.toLowerCase() === name.toLowerCase())
                            ? current
                            : [...current, { name }]
                        : current.filter((item) => item.name.toLowerCase() !== name.toLowerCase()),
                );
                void queryClient.invalidateQueries({ queryKey: favoritesQueryKey });
            }),
        [favoritesQueryKey, queryClient, subscribeToWalletEvents],
    );

    const categories = useMemo(
        () => [
            { label: t`All`, value: 'all' },
            ...(hotCoins?.size ? [{ label: t`Hot`, value: HOT_CATEGORY }] : []),
            ...(categoriesQuery.data?.length
                ? categoriesQuery.data
                      .filter(({ name }) => name.toLowerCase() !== 'all')
                      .map(({ display_name, name }) => ({ label: display_name, value: name }))
                : []),
        ],
        [categoriesQuery.data, hotCoins?.size],
    );

    const tokenCategories = useMemo(() => {
        const result = new Map<string, string[]>();
        for (const token of tokensQuery.data ?? []) {
            const name = token.name.toLowerCase();
            result.set(name, [...(result.get(name) ?? []), token.category_name]);
        }

        return result;
    }, [tokensQuery.data]);

    useEffect(() => {
        if (categories.some(({ value }) => value === category)) return;
        setCategory(categories[1]?.value ?? categories[0].value);
    }, [categories, category]);

    const favorites = useMemo(
        () => new Map((favoritesQuery.data ?? []).map(({ name }, index) => [name.toLowerCase(), index + 1])),
        [favoritesQuery.data],
    );
    const selectedFavorite = favorites.has(toRawPerpsMarketName(selectedCoin).toLowerCase());
    useEffect(() => {
        onSelectedFavoriteChange?.(selectedFavorite);
    }, [onSelectedFavoriteChange, selectedFavorite]);
    const favoriteMutation = useMutation({
        mutationFn: async ({ name, favorite }: { name: string; favorite: boolean }) => {
            if (favorite) return removePerpsFavorite(name);
            return createPerpsFavorite(name);
        },
        onMutate: async ({ name, favorite }) => {
            await queryClient.cancelQueries({ queryKey: favoritesQueryKey });
            const previous = queryClient.getQueryData<PerpsFavorite[]>(favoritesQueryKey);
            queryClient.setQueryData<PerpsFavorite[]>(favoritesQueryKey, (current = []) =>
                favorite
                    ? current.filter((item) => item.name.toLowerCase() !== name.toLowerCase())
                    : [...current, { name }],
            );
            return { previous };
        },
        onError: (error, { favorite }, context) => {
            queryClient.setQueryData(favoritesQueryKey, context?.previous);
            enqueueMessageFromError(error, favorite ? t`Failed to unpin market` : t`Failed to pin market`);
        },
        onSuccess: (_data, { favorite, name }) => {
            const data = {
                type: 'PERPS_FAVORITE_CHANGED',
                name,
                favorite: !favorite,
            } satisfies PerpsFavoriteChanged;
            void iframeBridgeProvider.request(
                IframeBridgeMethod.FIREFLY_WALLET_NOTIFY,
                { type: data.type, data },
                { targetIframeId: FIREFLY_WALLET_IFRAME_ID },
            );
        },
        onSettled: () => queryClient.invalidateQueries({ queryKey: favoritesQueryKey }),
    });
    const { mutate: mutateFavorite } = favoriteMutation;
    const toggleFavorite = useCallback(
        (coin: string) => {
            if (!profileId) {
                openLoginModal();
                return;
            }
            const name = toRawPerpsMarketName(coin);
            mutateFavorite({ name, favorite: favorites.has(name.toLowerCase()) });
        },
        [mutateFavorite, favorites, profileId],
    );
    // Set from the Popover render prop so the memoized rows get a stable select handler.
    const closeRef = useRef<() => void>(undefined);
    const marketListRef = useRef<VirtuosoHandle>(null);
    const selectCategory = useCallback(
        (value: PerpsMarketCategory, active: boolean, event: MouseEvent<HTMLButtonElement>) => {
            if (!active) {
                setCategory(value);
                return;
            }
            // The market list scrolls in its own viewport below the tabs.
            handleTabReselect(event, () => marketListRef.current?.scrollToIndex(0));
        },
        [],
    );
    const selectMarket = useCallback(
        (coin: string) => {
            onSelect(coin);
            setQuery('');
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
                query,
                category,
            ),
        [category, favorites, hotCoins, markets, query, tokenCategories],
    );
    const isFavoritePending = favoriteMutation.isPending;
    const renderMarketRow = useCallback(
        (_: number, market: (typeof orderedMarkets)[number]) => (
            <MarketRow
                coin={market.coin}
                maxLeverage={market.maxLeverage}
                szDecimals={market.szDecimals}
                lastPrice={market.lastPrice}
                priceChange={market.priceChange}
                priceChangeRatio={market.priceChangeRatio}
                fundingRate={market.fundingRate}
                volume={market.volume}
                openInterest={market.openInterest}
                favorite={market.favorite}
                selected={market.coin === selectedCoin}
                favoriteDisabled={isFavoritePending}
                hidePin={category === HOT_CATEGORY}
                onSelect={selectMarket}
                onToggleFavorite={toggleFavorite}
            />
        ),
        [category, isFavoritePending, selectMarket, selectedCoin, toggleFavorite],
    );
    const mobilePrimaryCategories = useMemo(() => {
        const preferredValues = new Set(['all', 'crypto', 'stocks']);
        const preferredCategories = categories.filter(({ value }) => preferredValues.has(value.toLowerCase()));
        if (preferredCategories.length >= 3) return preferredCategories.slice(0, 3);

        const fallbackCategories = categories.filter(({ value }) => !preferredValues.has(value.toLowerCase()));
        return [...preferredCategories, ...fallbackCategories.slice(0, 3 - preferredCategories.length)];
    }, [categories]);
    const mobileMoreCategories = useMemo(() => {
        const primaryValues = new Set(mobilePrimaryCategories.map(({ value }) => value));
        return categories.filter(({ value }) => !primaryValues.has(value));
    }, [categories, mobilePrimaryCategories]);
    const selectedMoreCategory = mobileMoreCategories.find(({ value }) => value === category);

    return (
        <Popover className={cn(styles.marketSelector, 'relative min-w-0')}>
            {({ open, close }) => {
                closeRef.current = close;
                const marketIcon = (
                    <PerpsCoinIcon
                        aria-hidden
                        className={cn(styles.marketIcon, 'mr-1')}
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
                                    <h2 className="text-base font-bold leading-6">{selectedMarketDisplayName}</h2>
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
                const panelContent = (
                    <div className={cn({ [styles.mobileMarketSheetContent]: isMobile })}>
                        <label className="flex h-10 shrink-0 items-center gap-2 rounded-xl border border-fieldBorder bg-lightBg px-3 text-second focus-within:ring-1 focus-within:ring-highlight">
                            <SearchIcon className="size-5 shrink-0" />
                            <input
                                type="search"
                                aria-label={t`Search markets`}
                                value={query}
                                placeholder={t`Search`}
                                className="min-w-0 flex-1 appearance-none border-0 bg-transparent p-0 text-base leading-[18px] text-main outline-none placeholder:text-second focus:border-0 focus:ring-0 md:text-sm"
                                onChange={(event) => setQuery(event.target.value)}
                            />
                        </label>

                        {isMobile ? (
                            <div
                                className={styles.mobileMarketCategoryGrid}
                                role="tablist"
                                aria-label={t`Market categories`}
                            >
                                {mobilePrimaryCategories.map(({ value, label }) => (
                                    <button
                                        key={value}
                                        type="button"
                                        role="tab"
                                        aria-selected={category === value}
                                        className={cn(styles.mobileMarketCategoryButton, {
                                            [styles.mobileMarketCategoryButtonActive]: category === value,
                                        })}
                                        onClick={(event) => selectCategory(value, category === value, event)}
                                    >
                                        <span className="truncate">{label}</span>
                                    </button>
                                ))}
                                {mobileMoreCategories.length ? (
                                    <MoreActionMenu
                                        className="min-w-0"
                                        menuButton={
                                            <HeadlessMenuButton
                                                className={cn(styles.mobileMarketCategoryButton, {
                                                    [styles.mobileMarketCategoryButtonActive]:
                                                        Boolean(selectedMoreCategory),
                                                })}
                                            >
                                                <span className="truncate">
                                                    {selectedMoreCategory?.label ?? t`More`}
                                                </span>
                                                <ChevronDownIcon className="size-3 shrink-0" />
                                            </HeadlessMenuButton>
                                        }
                                    >
                                        {/* z-[60] keeps the panel above the mobile market sheet (z-50) */}
                                        <MenuGroup className="z-[60] max-h-64 overflow-y-auto">
                                            {mobileMoreCategories.map(({ value, label }) => (
                                                <MenuItem key={value}>
                                                    <MenuButton
                                                        className="min-w-[160px]"
                                                        onClick={() => setCategory(value)}
                                                    >
                                                        <span className="font-bold leading-[22px] text-main">
                                                            {label}
                                                        </span>
                                                        {category === value ? (
                                                            <CheckIcon
                                                                width={18}
                                                                height={18}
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
                        ) : (
                            <div
                                className="mt-3 flex h-12 items-stretch gap-5 border-b border-line"
                                role="tablist"
                                aria-label={t`Market categories`}
                            >
                                {categories.map(({ value, label }) => (
                                    <button
                                        key={value}
                                        type="button"
                                        role="tab"
                                        aria-selected={category === value}
                                        className={cn(
                                            'relative px-1 text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-highlight',
                                            category === value ? 'text-highlight' : 'text-second',
                                        )}
                                        onClick={(event) => selectCategory(value, category === value, event)}
                                    >
                                        {label}
                                        {category === value ? (
                                            <span className="absolute inset-x-0 bottom-0 h-1 rounded-full bg-highlight" />
                                        ) : null}
                                    </button>
                                ))}
                            </div>
                        )}

                        <div
                            className={cn(
                                'no-scrollbar',
                                isMobile ? styles.mobileMarketTableViewport : 'overflow-x-auto',
                            )}
                        >
                            <div className={cn(styles.marketTable, { [styles.mobileMarketTable]: isMobile })}>
                                <div
                                    className={cn(
                                        styles.marketGrid,
                                        'grid h-[38px] shrink-0 items-center gap-2 px-3 text-xs font-medium leading-[14px] text-second',
                                    )}
                                >
                                    <span>
                                        <Trans>Market</Trans>
                                    </span>
                                    <span>
                                        <Trans>Last Price</Trans>
                                    </span>
                                    <span>
                                        <Trans>24h Change</Trans>
                                    </span>
                                    <span>
                                        <Trans>8h Funding</Trans>
                                    </span>
                                    <span>
                                        <Trans>Volume</Trans>
                                    </span>
                                    <span>
                                        <Trans>Open Interest</Trans>
                                    </span>
                                </div>

                                {orderedMarkets.length ? (
                                    <VirtualList
                                        virtuosoRef={marketListRef}
                                        role="listbox"
                                        className={cn('no-scrollbar pr-2', { [styles.mobileMarketList]: isMobile })}
                                        style={
                                            isMobile
                                                ? undefined
                                                : {
                                                      height: Math.min(
                                                          orderedMarkets.length * MARKET_ROW_HEIGHT,
                                                          MARKET_LIST_MAX_HEIGHT,
                                                      ),
                                                  }
                                        }
                                        data={orderedMarkets}
                                        fixedItemHeight={MARKET_ROW_HEIGHT}
                                        increaseViewportBy={MARKET_ROW_HEIGHT * 4}
                                        computeItemKey={getMarketKey}
                                        itemContent={renderMarketRow}
                                    />
                                ) : isLoading ? (
                                    <div role="status" aria-label={t`Loading markets`} className="flex flex-col p-2">
                                        {MARKET_SKELETON_KEYS.map((key) => (
                                            <Skeleton key={key} className="h-10 w-full" />
                                        ))}
                                    </div>
                                ) : (
                                    <NoResultsFallback size="sm" message={<Trans>No markets found</Trans>} />
                                )}
                            </div>
                        </div>
                    </div>
                );

                return (
                    <>
                        <div className={cn(styles.marketSelectorRow, 'flex min-w-0 items-center gap-2')}>
                            <PerpsPinButton
                                pinned={selectedFavorite}
                                label={
                                    selectedFavorite
                                        ? t`Unpin ${selectedMarketDisplayName}`
                                        : t`Pin ${selectedMarketDisplayName}`
                                }
                                className={cn(styles.marketFavorite, 'size-5')}
                                disabled={favoriteMutation.isPending}
                                onClick={() => toggleFavorite(selectedCoin)}
                            />
                            <PopoverButton
                                aria-label={t`Select market`}
                                className={cn(
                                    styles.marketSelectorTrigger,
                                    'flex min-h-[41px] min-w-0 items-center gap-1 text-left outline-none hover:opacity-80 focus-visible:rounded focus-visible:ring-2 focus-visible:ring-highlight',
                                )}
                            >
                                {marketIconWithDescription}
                                <span className={styles.marketCopy}>
                                    <span
                                        data-testid="perps-selected-market"
                                        className={cn(styles.marketName, 'min-w-0 truncate font-semibold text-main')}
                                    >
                                        {selectedMarketDisplayName}
                                    </span>
                                    {isLoading ? (
                                        <Skeleton className="h-5 w-10 shrink-0" />
                                    ) : (
                                        <Badge className={styles.marketLeverage}>{leverage ?? '--'}</Badge>
                                    )}
                                    <ChevronDownIcon
                                        className={cn(
                                            styles.marketArrow,
                                            'size-4 shrink-0 text-main transition-transform',
                                            { 'rotate-180': open },
                                        )}
                                    />
                                </span>
                            </PopoverButton>
                            {action}
                        </div>

                        {isMobile ? (
                            <Transition appear show={open} as={Fragment}>
                                <Dialog as="div" className="relative z-50" onClose={() => close()}>
                                    <Transition.Child
                                        as={Fragment}
                                        enter="ease-out duration-300"
                                        enterFrom="opacity-0"
                                        enterTo="opacity-100"
                                        leave="ease-in duration-200"
                                        leaveFrom="opacity-100"
                                        leaveTo="opacity-0"
                                    >
                                        <div className="fixed inset-0 z-40 bg-main/25 backdrop-blur-[1px]" />
                                    </Transition.Child>
                                    <Transition.Child
                                        as={Fragment}
                                        enter="transition-transform ease-out duration-300"
                                        enterFrom="translate-y-full"
                                        enterTo="translate-y-0"
                                        leave="transition-transform ease-in duration-200"
                                        leaveFrom="translate-y-0"
                                        leaveTo="translate-y-full"
                                    >
                                        <Dialog.Panel className={styles.mobileMarketSheet}>
                                            <div className="flex shrink-0 flex-col px-4">
                                                <div className="bg-third/40 mx-auto mt-2 h-1 w-10 rounded-full" />
                                                <div className="flex h-14 items-center justify-between">
                                                    <Dialog.Title as="h2" className="text-lg font-bold text-main">
                                                        <Trans>Select Market</Trans>
                                                    </Dialog.Title>
                                                    <CloseButton
                                                        shape="circle"
                                                        className="bg-lightBg hover:bg-line active:bg-line"
                                                        onClick={close}
                                                    />
                                                </div>
                                            </div>
                                            {panelContent}
                                        </Dialog.Panel>
                                    </Transition.Child>
                                </Dialog>
                            </Transition>
                        ) : (
                            <PopoverPanel
                                transition
                                anchor="bottom start"
                                className={cn(
                                    styles.marketPopover,
                                    'z-50 mt-1 w-[min(978px,calc(100vw-24px))] origin-top-left overflow-hidden rounded-2xl border border-secondaryLine bg-primaryBottom text-main shadow-[0_16px_20px_rgba(64,61,87,0.1)] transition duration-150 ease-out data-[closed]:scale-95 data-[closed]:opacity-0 dark:shadow-none',
                                )}
                            >
                                {panelContent}
                            </PopoverPanel>
                        )}
                    </>
                );
            }}
        </Popover>
    );
});

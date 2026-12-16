'use client';

import type { PerpsIntent } from '@dimensiondev/iframe-bridge';
import { type PerpsAddress, usePerpsComputedAccountValue, usePerpsMarkets } from '@dimensiondev/perps-react';
import { ActionButton } from '@dimensiondev/ui/ActionButton';
import { NoResultsFallback } from '@dimensiondev/ui/NoResultsFallback';
import { Trans } from '@lingui/react/macro';
import { useQuery } from '@tanstack/react-query';
import BigNumber from 'bignumber.js';
import { memo, useMemo } from 'react';

import { usePerpsFavorites } from '#/components/Perps/hooks/usePerpsFavorites.js';
import { toDisplayPerpsMarketName, toPerpsCoinDisplayName } from '#/components/Perps/marketSelection.js';
import { fetchPerpsHotMarkets, PERPS_HOT_MARKETS_REFRESH_MS } from '#/components/Perps/perpsHotMarketsQuery.js';
import styles from '#/components/Perps/PerpsResponsive.module.css';

const MAX_SUGGESTED_MARKETS = 3;

interface Props {
    address: PerpsAddress;
    onIntent: (intent: PerpsIntent) => void;
    onSelectMarket: (coin: string) => void;
}

/**
 * "No open positions" with a next step: an account with no money is offered Deposit, any other
 * account up to three markets to look at, its favourites first and the hot list otherwise.
 */
export const PerpsPositionsEmptyState = memo(function PerpsPositionsEmptyState({
    address,
    onIntent,
    onSelectMarket,
}: Props) {
    const { accountValue, isLoading: isAccountValueLoading } = usePerpsComputedAccountValue(address);
    const markets = usePerpsMarkets();
    const { favorites, isLoading: isFavoritesLoading } = usePerpsFavorites();
    const accountBalance = new BigNumber(accountValue ?? '');
    const isUnfunded = !isAccountValueLoading && (!accountBalance.isFinite() || accountBalance.lte(0));

    // Favourites are stored lower-cased; map them back to the listed market names, live markets only.
    const favoriteMarkets = useMemo(() => {
        if (!favorites.size) return [];
        const listed = (markets.data ?? []).flatMap((metadata) =>
            metadata.universe.filter((market) => !market.isDelisted).map((market) => market.name),
        );
        return listed
            .flatMap((name) => {
                const rank = favorites.get(name.toLowerCase());
                return rank === undefined ? [] : [{ name, rank }];
            })
            .toSorted((first, second) => first.rank - second.rank)
            .slice(0, MAX_SUGGESTED_MARKETS)
            .map(({ name }) => name);
    }, [favorites, markets.data]);
    const hotMarketsQuery = useQuery({
        queryKey: ['perps', 'hot-markets'],
        queryFn: fetchPerpsHotMarkets,
        staleTime: PERPS_HOT_MARKETS_REFRESH_MS,
        enabled: !isUnfunded && !isFavoritesLoading && favoriteMarkets.length === 0,
    });
    const suggestedMarkets = favoriteMarkets.length
        ? favoriteMarkets
        : (hotMarketsQuery.data ?? []).slice(0, MAX_SUGGESTED_MARKETS).map(({ coin }) => coin);

    if (isUnfunded) {
        return (
            <NoResultsFallback
                size="sm"
                fill
                data-perps-account-empty=""
                className="min-h-[72px] flex-1 max-lg:flex-none max-lg:py-8"
                message={<Trans>No open positions</Trans>}
                description={<Trans>Deposit USDC to place your first trade.</Trans>}
                action={
                    <span className={styles.emptyAction}>
                        <ActionButton variant="secondary" size="sm" onClick={() => onIntent({ kind: 'deposit' })}>
                            <Trans>Deposit</Trans>
                        </ActionButton>
                    </span>
                }
            />
        );
    }

    return (
        <NoResultsFallback
            size="sm"
            fill
            data-perps-account-empty=""
            className="min-h-[72px] flex-1 max-lg:flex-none max-lg:py-8"
            message={<Trans>No open positions</Trans>}
            description={
                suggestedMarkets.length === 0 ? undefined : favoriteMarkets.length ? (
                    <Trans>Pick up one of your favorite markets.</Trans>
                ) : (
                    <Trans>See what is moving right now.</Trans>
                )
            }
            action={
                suggestedMarkets.length ? (
                    <div className="flex flex-wrap justify-center gap-2">
                        {suggestedMarkets.map((coin) => (
                            <ActionButton
                                key={coin}
                                variant="secondary"
                                size="sm"
                                onClick={() => onSelectMarket(toDisplayPerpsMarketName(coin))}
                            >
                                {toPerpsCoinDisplayName(coin)}
                            </ActionButton>
                        ))}
                    </div>
                ) : undefined
            }
        />
    );
});

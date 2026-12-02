'use client';

import { useAsyncFn } from '@dimensiondev/hooks/useAsyncFn';
import type { PerpsOrderDirection } from '@dimensiondev/iframe-bridge';
import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { fetchPerpsCard } from '@dimensiondev/ui/perpsCardFetch';
import { cn } from '@dimensiondev/utils/cn';
import { Trans } from '@lingui/react/macro';
import { useQuery } from '@tanstack/react-query';
import { memo } from 'react';

import { useOpenPerpsOrder } from '#/components/Perps/hooks/useOpenPerpsOrder.js';
import { FEATURE_FLAGS } from '#/constants/featureFlags.js';
import { STALE_TIMES } from '#/constants/query.js';
import { isTokenPerpsMarket } from '#/helpers/perps/isTokenPerpsMarket.js';
import type { CoinGeckoToken } from '#/providers/types/CoinGecko.js';

interface Props {
    token: CoinGeckoToken;
    className?: string;
}

/** Long / Short shortcuts into the perps order form, for tokens that have a Hyperliquid market. */
export const TokenPerpsButtons = memo(function TokenPerpsButtons({ token, className }: Props) {
    const coin = token.symbol.toUpperCase();
    // The rank and CoinGecko checks need no market data, so most token pages never ask Hyperliquid.
    const isCandidate = FEATURE_FLAGS.perpetuals && isTokenPerpsMarket(token, token.price);
    const { data: market } = useQuery({
        queryKey: ['token-perps-market', coin],
        queryFn: ({ signal }) => fetchPerpsCard({ coin }, signal),
        enabled: isCandidate,
        staleTime: STALE_TIMES.MINUTE_5,
    });
    const openPerpsOrder = useOpenPerpsOrder();
    const [{ loading }, handleOpen] = useAsyncFn(
        (direction: PerpsOrderDirection) => openPerpsOrder(coin, direction),
        [openPerpsOrder, coin],
    );

    if (!isCandidate || !isTokenPerpsMarket(token, market?.markPriceUsd)) return null;

    const buttonClassName = 'rounded-full px-3 py-2 text-medium font-bold leading-4 text-white md:px-4';
    return (
        <div className={cn('flex items-center gap-1', className)}>
            <ClickableButton
                className={cn(buttonClassName, 'bg-successSolid')}
                disabled={loading}
                onClick={() => handleOpen('buy')}
            >
                <Trans>Long</Trans>
            </ClickableButton>
            <ClickableButton
                className={cn(buttonClassName, 'bg-dangerSolid')}
                disabled={loading}
                onClick={() => handleOpen('sell')}
            >
                <Trans>Short</Trans>
            </ClickableButton>
        </div>
    );
});

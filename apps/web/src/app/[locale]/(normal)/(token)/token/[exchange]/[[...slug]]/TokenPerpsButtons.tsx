'use client';

import { useAsyncFn } from '@dimensiondev/hooks/useAsyncFn';
import { TrendingDownIcon } from '@dimensiondev/icons/TrendingDownIcon';
import { TrendingUpIcon } from '@dimensiondev/icons/TrendingUpIcon';
import type { PerpsOrderDirection } from '@dimensiondev/iframe-bridge';
import { ActionButton } from '@dimensiondev/ui/ActionButton';
import { cn } from '@dimensiondev/utils/cn';
import { Trans } from '@lingui/react/macro';
import { memo } from 'react';

import { useOpenPerpsOrder } from '#/components/Perps/hooks/useOpenPerpsOrder.js';
import { useTokenPerpsCoin } from '#/components/TokenProfile/useTokenPerpsCoin.js';
import type { CoinGeckoToken } from '#/providers/types/CoinGecko.js';

interface Props {
    token: CoinGeckoToken;
    className?: string;
}

/** Long / Short shortcuts into the perps order form, for tokens that have a Hyperliquid market. */
export const TokenPerpsButtons = memo(function TokenPerpsButtons({ token, className }: Props) {
    const coin = useTokenPerpsCoin(token);
    const openPerpsOrder = useOpenPerpsOrder();
    const [{ loading }, handleOpen] = useAsyncFn(
        async (direction: PerpsOrderDirection) => {
            if (coin) await openPerpsOrder(coin, direction);
        },
        [openPerpsOrder, coin],
    );

    if (!coin) return null;

    return (
        <div className={cn('flex items-center gap-1', className)}>
            <ActionButton variant="success" size="pill" disabled={loading} onClick={() => handleOpen('buy')}>
                <TrendingUpIcon width={16} height={16} aria-hidden />
                <Trans>Long</Trans>
            </ActionButton>
            <ActionButton variant="danger" size="pill" disabled={loading} onClick={() => handleOpen('sell')}>
                <TrendingDownIcon width={16} height={16} aria-hidden />
                <Trans>Short</Trans>
            </ActionButton>
        </div>
    );
});

'use client';

import { useRouter } from '@bprogress/next';
import { NotificationType } from '@dimensiondev/enums';
import { PerpetualsIcon } from '@dimensiondev/icons/PerpetualsIcon';
import { Trans } from '@lingui/react/macro';
import { memo, useCallback } from 'react';

import { UnifiedNotificationBase } from '#/components/Notification/UnifiedNotificationItem.js';
import { toPerpsMarketPath } from '#/components/Perps/marketSelection.js';
import type { PerpsNotification } from '#/providers/types/Firefly.js';

interface PerpsNotificationItemProps {
    notification: PerpsNotification;
}

/** The display coin (e.g. `BTC`) extracted from the market pair (e.g. `BTC-USDC`). */
function resolvePerpsCoin(data: PerpsNotification['data']): string | null {
    const coin = data.coin ?? data.symbol;
    if (!coin) return null;
    const base = coin.toUpperCase().endsWith('-USDC') ? coin.slice(0, -'-USDC'.length) : coin;
    return base || null;
}

/** A market pair the perps page can route to (e.g. `BTC-USDC`); bare tickers cannot. */
function isPerpsMarketPair(value: string | undefined): value is string {
    return !!value && value.toUpperCase().endsWith('-USDC');
}

export const PerpsNotificationItem = memo<PerpsNotificationItemProps>(function PerpsNotificationItem({ notification }) {
    const router = useRouter();
    const { data, type } = notification;
    const coin = resolvePerpsCoin(data);
    const amount = data.amount ?? data.size;
    const price = data.price;

    // `symbol` only replaces a missing `coin` when it is a full market pair;
    // a bare ticker would route to a market that may not exist.
    const clickTarget = data.coin || (isPerpsMarketPair(data.symbol) ? data.symbol : undefined);

    const handleClick = useCallback(() => {
        if (!clickTarget) return;
        router.push(toPerpsMarketPath(clickTarget));
    }, [router, clickTarget]);

    return (
        <UnifiedNotificationBase
            timestamp={notification.timestamp ?? Date.now()}
            icon={<PerpetualsIcon className="text-secondary" width={24} height={24} />}
            title={
                type === NotificationType.PerpsFilled ? (
                    <Trans>Order Filled</Trans>
                ) : type === NotificationType.PerpsTp ? (
                    <Trans>Take Profit Executed</Trans>
                ) : type === NotificationType.PerpsSl ? (
                    <Trans>Stop Loss Triggered</Trans>
                ) : (
                    <Trans>Position Liquidated</Trans>
                )
            }
            onClick={handleClick}
            isClickable={!!clickTarget}
        >
            <div className="mt-1 text-medium font-medium leading-5 text-main">
                {type === NotificationType.PerpsFilled ? (
                    amount && price ? (
                        <Trans>
                            Your {data.side ?? ''} order for {amount} {coin} filled at ${price}.
                        </Trans>
                    ) : (
                        <Trans>Your order was filled.</Trans>
                    )
                ) : type === NotificationType.PerpsTp ? (
                    <Trans>Your {coin} TP order was filled.</Trans>
                ) : type === NotificationType.PerpsSl ? (
                    <Trans>Your {coin} SL order was triggered to protect your capital.</Trans>
                ) : (
                    <Trans>Your {coin} position has been liquidated.</Trans>
                )}
            </div>
        </UnifiedNotificationBase>
    );
});

'use client';

import { useRouter } from '@bprogress/next';
import { NotificationType } from '@dimensiondev/enums';
import { PerpetualsIcon } from '@dimensiondev/icons/PerpetualsIcon';
import { t } from '@lingui/core/macro';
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

/** The first non-empty string among the payload candidates for a field. */
function firstString(...values: unknown[]): string | undefined {
    for (const value of values) if (typeof value === 'string' && value) return value;
    return undefined;
}

export interface PerpsNotificationDisplay {
    coin: string | null;
    amount: string | null;
    price: string | null;
    /** The raw `side` payload value; localization happens in the component. */
    rawSide: string | undefined;
    /** Any non-empty `coin`/`symbol`; the perps route resolves a bare ticker too. */
    clickTarget: string | null;
}

/**
 * Maps the raw payload onto render inputs. The payload contract is still
 * settling, so each field degrades independently (see the subtitle ladder).
 */
export function resolvePerpsNotificationDisplay(data: PerpsNotification['data']): PerpsNotificationDisplay {
    return {
        coin: resolvePerpsCoin(data),
        amount: firstString(data.amount, data.size) ?? null,
        price: firstString(data.price, data.avg_price, data.avgPrice) ?? null,
        rawSide: data.side,
        clickTarget: firstString(data.coin, data.symbol) ?? null,
    };
}

/** `B`/`buy` and `S`/`sell` are the spellings the writers have used; keep anything else as-is. */
function formatPerpsSide(rawSide: string | undefined): string | null {
    if (rawSide === 'B' || rawSide === 'buy') return t`Buy`;
    if (rawSide === 'S' || rawSide === 'sell') return t`Sell`;
    if (rawSide) return rawSide.charAt(0).toUpperCase() + rawSide.slice(1);
    return null;
}

export const PerpsNotificationItem = memo<PerpsNotificationItemProps>(function PerpsNotificationItem({ notification }) {
    const router = useRouter();
    const { data, type } = notification;
    const { coin, amount, price, rawSide, clickTarget } = resolvePerpsNotificationDisplay(data);
    const side = formatPerpsSide(rawSide);

    const handleClick = useCallback(() => {
        if (!clickTarget) return;
        router.push(toPerpsMarketPath(clickTarget));
    }, [router, clickTarget]);

    return (
        <UnifiedNotificationBase
            timestamp={notification.timestamp ?? Date.now()}
            icon={<PerpetualsIcon className="text-secondary" width={24} height={24} />}
            title={
                <span className="font-bold">
                    {type === NotificationType.PerpsFilled ? (
                        <Trans>Order Filled</Trans>
                    ) : type === NotificationType.PerpsTp ? (
                        <Trans>Take Profit Executed</Trans>
                    ) : type === NotificationType.PerpsSl ? (
                        <Trans>Stop Loss Triggered</Trans>
                    ) : (
                        <Trans>Position Liquidated</Trans>
                    )}
                </span>
            }
            onClick={handleClick}
            isClickable={!!clickTarget}
        >
            <div className="mt-1 text-medium font-medium leading-5 text-main">
                {type === NotificationType.PerpsFilled ? (
                    side && amount && price && coin ? (
                        <Trans>
                            Your {side} order for {amount} {coin} filled at ${price}.
                        </Trans>
                    ) : amount && price && coin ? (
                        <Trans>
                            Your order for {amount} {coin} filled at ${price}.
                        </Trans>
                    ) : side && amount && coin ? (
                        <Trans>
                            Your {side} order for {amount} {coin} filled.
                        </Trans>
                    ) : amount && coin ? (
                        <Trans>
                            Your order for {amount} {coin} filled.
                        </Trans>
                    ) : coin ? (
                        <Trans>Your {coin} order was filled.</Trans>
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

'use client';

import { useRouter } from '@bprogress/next';
import { NotificationType } from '@dimensiondev/enums';
import { PerpetualsIcon } from '@dimensiondev/icons/PerpetualsIcon';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { memo, type ReactNode, useCallback } from 'react';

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
    /** The raw `post_body` sentence, shown verbatim like the native apps do. */
    body: string | null;
    /** Any non-empty `coin`/`symbol`; the perps route resolves a bare ticker too. */
    clickTarget: string | null;
}

/**
 * Maps the raw payload onto render inputs. Live rows carry the details only in
 * the pre-formatted `post_body` (no `coin`/`side`/`amount`/`price`), so the
 * sentence is shown as-is; the structured fields, once the writers send them,
 * only feed the coin fallback and the click target.
 */
export function resolvePerpsNotificationDisplay(data: PerpsNotification['data']): PerpsNotificationDisplay {
    return {
        coin: resolvePerpsCoin(data),
        body: firstString(data.post_body) ?? null,
        clickTarget: firstString(data.coin, data.symbol) ?? null,
    };
}

export const PerpsNotificationItem = memo<PerpsNotificationItemProps>(function PerpsNotificationItem({ notification }) {
    const router = useRouter();
    const { data, type } = notification;
    const { coin, body, clickTarget } = resolvePerpsNotificationDisplay(data);

    const handleClick = useCallback(() => {
        if (!clickTarget) return;
        router.push(toPerpsMarketPath(clickTarget));
    }, [router, clickTarget]);

    // Rows without a post_body degrade to a coin sentence; the title alone carries the event.
    const fallbackBody: ReactNode = (() => {
        switch (type) {
            case NotificationType.PerpsFilled:
                return coin ? t`Your ${coin} order was filled.` : t`Your order was filled.`;
            case NotificationType.PerpsTp:
                return coin ? t`Your ${coin} TP order was filled.` : null;
            case NotificationType.PerpsSl:
                return coin ? t`Your ${coin} SL order was triggered to protect your capital.` : null;
            default:
                return coin ? t`Your ${coin} position has been liquidated.` : null;
        }
    })();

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
            {(body ?? fallbackBody) ? (
                <div className="mt-1 text-medium font-medium leading-5 text-main">{body ?? fallbackBody}</div>
            ) : null}
        </UnifiedNotificationBase>
    );
});

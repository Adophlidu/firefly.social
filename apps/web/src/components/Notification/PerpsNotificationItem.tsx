'use client';

import { useRouter } from '@bprogress/next';
import { NotificationType } from '@dimensiondev/enums';
import { PerpetualsIcon } from '@dimensiondev/icons/PerpetualsIcon';
import { WarningTriangleIcon } from '@dimensiondev/icons/WarningTriangleIcon';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { memo, type ReactNode, useCallback } from 'react';

import { UnifiedNotificationBase } from '#/components/Notification/UnifiedNotificationItem.js';
import { toPerpsMarketPath } from '#/components/Perps/marketSelection.js';
import { resolvePerpsNearLiqMarket } from '#/helpers/collapsePerpsNearLiqNotifications.js';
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

/**
 * The in-app perps path carried by `location_url`, e.g.
 * `https://staging.firefly.social/perpetuals/NEAR?accountTab=positions` →
 * `/perpetuals/NEAR?accountTab=positions`. Only the path is kept (the writer's
 * host may be any environment) and only `/perpetuals/…` destinations are
 * accepted, so a stray URL cannot send the user somewhere unexpected.
 */
function resolvePerpsPathFromLocationUrl(locationUrl: string | undefined): string | null {
    if (!locationUrl) return null;

    try {
        const url = new URL(locationUrl, 'https://firefly.social');
        return url.pathname.startsWith('/perpetuals/') ? `${url.pathname}${url.search}` : null;
    } catch {
        return null;
    }
}

export interface PerpsNotificationDisplay {
    coin: string | null;
    /** The raw `post_body` sentence, shown verbatim like the native apps do. */
    body: string | null;
    /** The path the row opens: `location_url` when it carries one, else the coin's market page. */
    clickTarget: string | null;
}

/**
 * Maps the raw payload onto render inputs. Live rows carry the details only in
 * the pre-formatted `post_body` and the `location_url` (no
 * `coin`/`side`/`amount`/`price`), so the sentence is shown as-is and the jump
 * follows `location_url` — which also keeps the writer's account tab. The
 * structured fields, once the writers send them, only feed the coin fallback
 * and the click fallback.
 */
export function resolvePerpsNotificationDisplay(data: PerpsNotification['data']): PerpsNotificationDisplay {
    const coin = firstString(data.coin, data.symbol);
    return {
        coin: resolvePerpsCoin(data),
        body: firstString(data.post_body) ?? null,
        clickTarget:
            resolvePerpsPathFromLocationUrl(firstString(data.location_url)) ?? (coin ? toPerpsMarketPath(coin) : null),
    };
}

export const PerpsNotificationItem = memo<PerpsNotificationItemProps>(function PerpsNotificationItem({ notification }) {
    const router = useRouter();
    const { data, type } = notification;
    const { coin, body, clickTarget } = resolvePerpsNotificationDisplay(data);
    const isNearLiq = type === NotificationType.PerpsNearLiq;
    // The alert carries its market only in the position link.
    const nearLiqMarket = isNearLiq ? resolvePerpsNearLiqMarket(data.location_url) : null;

    const handleClick = useCallback(() => {
        if (!clickTarget) return;
        router.push(clickTarget);
    }, [router, clickTarget]);

    // Rows without a post_body degrade to a coin sentence; the title alone carries the event.
    const fallbackBody: ReactNode = (() => {
        switch (type) {
            case NotificationType.PerpsNearLiq:
                return null;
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
            icon={
                isNearLiq ? (
                    <WarningTriangleIcon variant="filled" className="text-warn" width={24} height={24} />
                ) : (
                    <PerpetualsIcon className="text-secondary" width={24} height={24} />
                )
            }
            title={
                <span className="font-bold">
                    {isNearLiq ? (
                        <Trans>Liquidation Alert</Trans>
                    ) : type === NotificationType.PerpsFilled ? (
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
            {nearLiqMarket ? (
                <div className="mt-1 text-medium font-medium leading-5 text-main">
                    <Trans>
                        Your <span className="font-bold text-warn">{nearLiqMarket}</span> position is close to its
                        liquidation price.
                    </Trans>
                </div>
            ) : (body ?? fallbackBody) ? (
                <div className="mt-1 text-medium font-medium leading-5 text-main">{body ?? fallbackBody}</div>
            ) : null}
        </UnifiedNotificationBase>
    );
});

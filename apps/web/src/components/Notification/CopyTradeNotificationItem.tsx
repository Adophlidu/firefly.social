'use client';

import { useRouter } from '@bprogress/next';
import { Source } from '@dimensiondev/enums';
import { TradeIcon } from '@dimensiondev/icons/TradeIcon';
import { Trans } from '@lingui/react/macro';
import { BigNumber } from 'bignumber.js';
import { memo, useCallback, useMemo } from 'react';

import { SwapOperationDescription } from '#/components/Notification/SwapOperationDescription.js';
import { UnifiedNotificationBase } from '#/components/Notification/UnifiedNotificationItem.js';
import { getProfileUrl } from '#/helpers/getProfileUrl.js';
import { resolveTxPageUrl } from '#/helpers/resolveTxPageUrl.js';
import type { CopyTradeNotification, SwapActivity, SwapToken } from '#/providers/types/Firefly.js';

interface CopyTradeNotificationItemProps {
    notification: CopyTradeNotification;
}

function toSwapToken(
    token: Partial<Pick<SwapToken, 'symbol' | 'name' | 'logo' | 'address'>> & { amount?: string; decimal?: number },
    amount?: string,
): SwapToken | null {
    if (!token.symbol) return null;
    return {
        symbol: token.symbol,
        name: token.name ?? token.symbol,
        logo: token.logo ?? '',
        address: token.address ?? '',
        // The payload amounts are already human-scale.
        amount_num: amount ?? '0',
        amount_str: amount ?? '0',
        amount_usd: '0',
        decimal: token.decimal ?? 18,
        price: '0',
        history_price: null,
        price_change_24h: null,
    };
}

/**
 * Builds the swap card from the notification payload itself: the copy row
 * carries the full token pair, so no transaction-detail round-trip is needed.
 */
function formatCopyTradeActivity(notification: CopyTradeNotification, timestamp: number): SwapActivity | null {
    const { data } = notification;
    const fromToken = toSwapToken(
        {
            symbol: data.from_token_symbol,
            name: data.from_token_name,
            logo: data.from_token_logo,
            address: data.from_token_address,
            decimal: data.from_token_decimal,
        },
        data.from_token_amount,
    );
    const toToken = toSwapToken(
        {
            symbol: data.to_token_symbol,
            name: data.to_token_name,
            logo: data.to_token_logo,
            address: data.to_token_address,
            decimal: data.to_token_decimal,
        },
        data.to_token_amount,
    );
    if (!fromToken && !toToken) return null;

    return {
        owner: data.sender_address ?? '',
        chain_id: data.from_chain_id ?? 0,
        tx_status: 'success',
        error_msg: '',
        hash: data.hash,
        router_address: data.route_addr ?? '',
        dex_name: data.dex_name ?? '',
        dex_logo: data.dex_logo ?? '',
        timestamp: new BigNumber(Math.floor(timestamp / 1000)).toFixed(),
        block_number: '0',
        from_token: fromToken,
        to_token: toToken,
        source: 'firefly',
        like_count: 0,
        is_like: data.is_like ?? false,
        is_repost: false,
        is_cross_chain: data.to_chain_id !== undefined && data.from_chain_id !== data.to_chain_id,
        repost_count: 0,
    };
}

export const CopyTradeNotificationItem = memo<CopyTradeNotificationItemProps>(function CopyTradeNotificationItem({
    notification,
}) {
    const router = useRouter();
    const { user, hash, target_hash, from_chain_id } = notification.data;
    const userName = user?.display_name;
    const timestamp = notification.timestamp ?? Date.now();

    const activity = useMemo(() => formatCopyTradeActivity(notification, timestamp), [notification, timestamp]);

    const handleClick = useCallback(() => {
        const txHash = target_hash || hash;
        if (!txHash || !from_chain_id) return;
        router.push(resolveTxPageUrl(txHash, from_chain_id, activity ?? null));
    }, [router, target_hash, hash, from_chain_id, activity]);

    if (!userName) return null;

    return (
        <UnifiedNotificationBase
            user={user}
            userLink={getProfileUrl({ source: Source.Firefly, profileId: user.account_id })}
            timestamp={timestamp}
            icon={<TradeIcon className="text-secondary" width={24} height={24} />}
            title={
                <Trans>
                    <span className="font-bold">{userName}</span> copied your <strong>transaction</strong>
                </Trans>
            }
            onClick={handleClick}
            isClickable={!!(target_hash || hash) && !!from_chain_id}
        >
            {activity ? (
                <div className="mt-1.5">
                    <SwapOperationDescription activity={activity} />
                </div>
            ) : null}
        </UnifiedNotificationBase>
    );
});

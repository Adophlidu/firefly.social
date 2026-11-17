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
import { getStampAvatarByProfileId } from '#/helpers/getStampAvatarByProfileId.js';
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
 * Builds the swap card from the notification payload itself: v2 rows carry
 * the server-formatted swap feed record; v1 rows carry the full token pair.
 * Neither needs a transaction-detail round-trip.
 */
function formatCopyTradeActivity(notification: CopyTradeNotification, timestamp: number): SwapActivity | null {
    const { data } = notification;
    if (data.swap) return data.swap;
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
        hash: data.hash ?? '',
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
    const { user, hash, target_hash, from_chain_id, swap } = notification.data;
    const userName = user?.display_name;
    const timestamp = notification.timestamp ?? Date.now();

    const activity = useMemo(() => formatCopyTradeActivity(notification, timestamp), [notification, timestamp]);

    // The current ingestion shape keeps the tx hash and chain id only inside
    // the server-attached swap record.
    const txHash = target_hash || hash || swap?.hash;
    const chainId = from_chain_id ?? swap?.chain_id;

    const handleClick = useCallback(() => {
        if (!txHash || !chainId) return;
        router.push(resolveTxPageUrl(txHash, chainId, activity ?? null));
    }, [router, txHash, chainId, activity]);

    if (!userName) return null;

    // The producer never fills the avatar; resolve it through the stamp
    // service by the account uid (real photo when set, generated otherwise),
    // the same fallback the native apps use.
    const displayUser = user.avatar
        ? user
        : { ...user, avatar: getStampAvatarByProfileId(Source.Firefly, user.account_id) };

    return (
        <UnifiedNotificationBase
            user={displayUser}
            userLink={getProfileUrl({ source: Source.Firefly, profileId: user.account_id })}
            timestamp={timestamp}
            icon={<TradeIcon className="text-secondary" width={24} height={24} />}
            title={
                <Trans>
                    <span className="font-bold">{userName}</span> copied your <strong>transaction</strong>
                </Trans>
            }
            onClick={handleClick}
            isClickable={!!txHash && !!chainId}
        >
            {activity ? (
                <div className="mt-1.5">
                    <SwapOperationDescription activity={activity} />
                </div>
            ) : null}
        </UnifiedNotificationBase>
    );
});

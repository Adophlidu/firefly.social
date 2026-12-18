'use client';

import FireflyMonochromeIcon from '@dimensiondev/assets/firefly-monochrome.svg';
import { GiftIcon } from '@dimensiondev/icons/GiftIcon';
import { IframeBridgeMethod, iframeBridgeProvider } from '@dimensiondev/iframe-bridge';
import { formatTokenUSD } from '@dimensiondev/utils/formatTokenUSD';
import { Trans } from '@lingui/react/macro';
import { motion } from 'framer-motion';
import { memo } from 'react';

import { TimestampFormatter } from '#/components/TimeStampFormatter.js';
import { FIREFLY_WALLET_IFRAME_ID } from '#/constants/fireflyWallet.js';
import { waitForAuthorization } from '#/helpers/waitForPrivyAuthorization.js';
import type { PolymarketRewardNotification, PolymarketRewardNotificationData } from '#/providers/types/Firefly.js';
import { useFireflyWalletStore } from '#/store/useFireflyWalletStore.js';
import { useGlobalState } from '#/store/useGlobalStore.js';

interface PolymarketRewardNotificationItemProps {
    notification: PolymarketRewardNotification;
}

/**
 * The v2 `rank_reward` row reports `amount_usd` directly, with `amount_raw` as
 * a USDC integer string with 6 decimals (`"200000"` = $0.20) as the fallback.
 */
function parseRewardAmountUsd(data: PolymarketRewardNotificationData): number | null {
    if (typeof data.amount_usd === 'number' && data.amount_usd > 0) return data.amount_usd;
    if (typeof data.amount_raw_num === 'number' && data.amount_raw_num > 0) return data.amount_raw_num / 1e6;
    if (typeof data.amount_raw === 'string' && /^\d+$/.test(data.amount_raw)) {
        const value = Number(data.amount_raw) / 1e6;
        return Number.isFinite(value) && value > 0 ? value : null;
    }
    return null;
}

/**
 * Where the reward landed. Every reward written today is a Polymarket activity
 * reward (record types `polymarket_*` / `fifa_*`); anything else is assumed to
 * be a plain token payout to the Tokens Account.
 */
function isPredictionReward(data: PolymarketRewardNotificationData): boolean {
    const recordType = data.record_type ?? '';
    return recordType.startsWith('polymarket') || recordType.startsWith('fifa');
}

export const PolymarketRewardNotificationItem = memo(function PolymarketRewardNotificationItem({
    notification,
}: PolymarketRewardNotificationItemProps) {
    const title = typeof notification.data.title === 'string' ? notification.data.title.trim() : '';
    const body = typeof notification.data.post_body === 'string' ? notification.data.post_body.trim() : '';
    const rewardAmount = parseRewardAmountUsd(notification.data);

    const handleClick = async () => {
        // Open the in-app wallet (bottom-right) at Prediction > History > Trading Activities,
        // where reward records are listed. Mirrors the OpenOrderItem deep-link flow.
        if (!useFireflyWalletStore.getState().isAuthorized) {
            await waitForAuthorization();
        }
        iframeBridgeProvider.request(
            IframeBridgeMethod.FIREFLY_WALLET_NAVIGATE,
            { path: '/bet/history?tab=trading-activities' },
            { targetIframeId: FIREFLY_WALLET_IFRAME_ID },
        );
        useGlobalState.getState().updateFireflyWalletIsOpen(true);
    };

    return (
        <motion.div
            initial={false}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="cursor-pointer border-b border-secondaryLine px-4 py-3 hover:bg-bg dark:border-line"
            onClick={handleClick}
        >
            <div className="flex w-full items-start gap-4">
                <GiftIcon className="shrink-0 text-secondary" width={24} height={24} />
                <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0 truncate text-medium font-bold leading-4 text-main">
                            {title || <Trans>Firefly Rewards</Trans>}
                        </div>
                        <div className="flex shrink-0 items-center space-x-2">
                            <FireflyMonochromeIcon
                                fontSize={15}
                                width={15}
                                height={15}
                                className="inline shrink-0 text-second"
                            />
                            <span className="text-xs leading-4 text-secondary">
                                <TimestampFormatter time={notification.timestamp} />
                            </span>
                        </div>
                    </div>

                    {body ? (
                        <p className="mt-2 line-clamp-4 whitespace-pre-line break-words text-medium leading-5 text-main">
                            {body}
                        </p>
                    ) : (
                        <div className="mt-2 text-medium font-medium leading-4 text-main">
                            {rewardAmount !== null ? (
                                isPredictionReward(notification.data) ? (
                                    <Trans>
                                        You have <span className="font-bold">{formatTokenUSD(rewardAmount)}</span>{' '}
                                        rewards sent to your Predictions Account.
                                    </Trans>
                                ) : (
                                    <Trans>
                                        You have <span className="font-bold">{formatTokenUSD(rewardAmount)}</span>{' '}
                                        rewards sent to your Tokens Account.
                                    </Trans>
                                )
                            ) : (
                                <Trans>Rewards have been sent to your account.</Trans>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </motion.div>
    );
});

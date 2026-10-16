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
import type { PolymarketRewardNotification } from '#/providers/types/Firefly.js';
import { useFireflyWalletStore } from '#/store/useFireflyWalletStore.js';
import { useGlobalState } from '#/store/useGlobalStore.js';

interface PolymarketRewardNotificationItemProps {
    notification: PolymarketRewardNotification;
}

/**
 * The reward endpoint reports the amount as a USDC integer string with 6 decimals
 * (`"12500000"` = $12.50); decimal strings are already human-scale. Same parsing
 * as the wallet's bet history.
 */
function parseRewardAmountUsd(amount?: string): number | null {
    if (!amount) return null;
    const value = /^\d+$/.test(amount) ? Number(amount) / 1e6 : Number(amount);
    return Number.isFinite(value) && value > 0 ? value : null;
}

export const PolymarketRewardNotificationItem = memo(function PolymarketRewardNotificationItem({
    notification,
}: PolymarketRewardNotificationItemProps) {
    const rewardAmount = parseRewardAmountUsd(notification.data.depositWithdraw?.amount);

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
                    <div className="flex items-center justify-between">
                        <div className="text-medium font-bold leading-4 text-main">
                            <Trans>Firefly Rewards</Trans>
                        </div>
                        <div className="flex items-center space-x-2">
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

                    <div className="mt-2 text-medium font-medium leading-4 text-main">
                        {rewardAmount !== null ? (
                            <Trans>
                                You have <span className="font-bold">{formatTokenUSD(rewardAmount)}</span> rewards sent
                                to your Predictions Account.
                            </Trans>
                        ) : (
                            <Trans>Rewards have been sent to your Prediction Account.</Trans>
                        )}
                    </div>
                </div>
            </div>
        </motion.div>
    );
});

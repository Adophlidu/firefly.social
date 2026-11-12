'use client';

import { useRouter } from '@bprogress/next';
import { Source } from '@dimensiondev/enums';
import { Trans } from '@lingui/react/macro';
import { useQuery } from '@tanstack/react-query';
import { memo, useCallback } from 'react';

import { SwapOperationDescription } from '#/components/Notification/SwapOperationDescription.js';
import { FireflyUserName, UnifiedNotificationBase } from '#/components/Notification/UnifiedNotificationItem.js';
import { getProfileUrl } from '#/helpers/getProfileUrl.js';
import { resolveTxPageUrl } from '#/helpers/resolveTxPageUrl.js';
import { getSwapActivityByHash } from '#/providers/firefly/endpoint/getSwapActivityByHash.js';
import type { LikeSwapNotification } from '#/providers/types/Firefly.js';

interface SwapLikeNotificationItemProps {
    notification: LikeSwapNotification;
}

export const SwapLikeNotificationItem = memo<SwapLikeNotificationItemProps>(function SwapLikeNotificationItem({
    notification,
}) {
    const router = useRouter();
    const { user, users, reaction_id, chain_id, swap } = notification.data;
    const userName = user?.display_name;
    // The current ingestion shape keeps the chain id only inside the swap record.
    const resolvedChainId = chain_id ?? swap?.chain_id;

    // v2 rows carry the swap feed record server-side; fetch only without it.
    // The fetch shares the transaction-detail cache key, so the tx page and
    // this row reuse one request.
    const { data: fetched } = useQuery({
        queryKey: ['swap-detail', reaction_id, resolvedChainId, false, false],
        queryFn: () => getSwapActivityByHash(reaction_id, resolvedChainId!, { waitForToken: false }),
        enabled: !swap && !!resolvedChainId,
    });
    const activity = swap ?? fetched;

    const handleClick = useCallback(() => {
        if (!resolvedChainId) return;
        router.push(resolveTxPageUrl(reaction_id, resolvedChainId, activity ?? null));
    }, [router, reaction_id, resolvedChainId, activity]);

    if (!userName) return null;

    // Aggregated rows (several likers of one transaction merged within a page)
    // render "A, B and N others liked your transaction".
    const reactors = users ?? [];

    return (
        <UnifiedNotificationBase
            user={user}
            userLink={getProfileUrl({ source: Source.Firefly, profileId: user.account_id })}
            timestamp={notification.timestamp}
            title={
                reactors.length === 2 ? (
                    <Trans>
                        <FireflyUserName user={reactors[0]} /> and <FireflyUserName user={reactors[1]} /> liked your{' '}
                        <strong>transaction</strong>
                    </Trans>
                ) : reactors.length > 2 ? (
                    <Trans>
                        <FireflyUserName user={reactors[0]} />, <FireflyUserName user={reactors[1]} /> and{' '}
                        {reactors.length - 2} others liked your <strong>transaction</strong>
                    </Trans>
                ) : (
                    <Trans>
                        <span className="font-bold">{userName}</span> liked your <strong>transaction</strong>
                    </Trans>
                )
            }
            onClick={handleClick}
        >
            {activity ? (
                <div className="mt-1.5">
                    <SwapOperationDescription activity={activity} />
                </div>
            ) : null}
        </UnifiedNotificationBase>
    );
});

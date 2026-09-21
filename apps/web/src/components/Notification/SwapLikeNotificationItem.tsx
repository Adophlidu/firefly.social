'use client';

import { useRouter } from '@bprogress/next';
import { Source } from '@dimensiondev/enums';
import { Trans } from '@lingui/react/macro';
import { useQuery } from '@tanstack/react-query';
import { memo, useCallback } from 'react';

import { SwapOperationDescription } from '#/components/Notification/SwapOperationDescription.js';
import { UnifiedNotificationBase } from '#/components/Notification/UnifiedNotificationItem.js';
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
    const { user, reaction_id, chain_id } = notification.data;
    const userName = user?.display_name;

    // Shares the transaction-detail cache key, so the tx page and this row reuse one fetch.
    const { data: activity } = useQuery({
        queryKey: ['swap-detail', reaction_id, chain_id, false, false],
        queryFn: () => getSwapActivityByHash(reaction_id, chain_id, { waitForToken: false }),
    });

    const handleClick = useCallback(() => {
        router.push(resolveTxPageUrl(reaction_id, chain_id, activity ?? null));
    }, [router, reaction_id, chain_id, activity]);

    if (!userName) return null;

    return (
        <UnifiedNotificationBase
            user={user}
            userLink={getProfileUrl({ source: Source.Firefly, profileId: user.account_id })}
            timestamp={notification.timestamp}
            title={
                <Trans>
                    <span className="font-bold">{userName}</span> liked your <strong>transaction</strong>
                </Trans>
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

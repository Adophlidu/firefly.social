'use client';

import { useRouter } from '@bprogress/next';
import MessagesIcon from '@dimensiondev/assets/message2.svg';
import { Source } from '@dimensiondev/enums';
import { Trans } from '@lingui/react/macro';
import { useQuery } from '@tanstack/react-query';
import { memo, useCallback, useMemo } from 'react';

import { SwapOperationDescription } from '#/components/Notification/SwapOperationDescription.js';
import { UnifiedNotificationBase } from '#/components/Notification/UnifiedNotificationItem.js';
import { getProfileUrl } from '#/helpers/getProfileUrl.js';
import { resolveTxPageUrl } from '#/helpers/resolveTxPageUrl.js';
import { getSwapActivityByHash } from '#/providers/firefly/endpoint/getSwapActivityByHash.js';
import type { SwapQuoteNotification } from '#/providers/types/Firefly.js';

interface SwapQuoteNotificationItemProps {
    notification: SwapQuoteNotification;
}

/**
 * The quote payload carries no chain id yet (backend follow-up): resolve the quoted
 * transaction from the `/tx/:chainId/:hash` embed URL, and fall back to hiding the
 * operation pill when neither is available.
 */
function parseSwapTxFromEmbeds(embeds?: string[]): { chainId: number; hash: string } | null {
    for (const embed of embeds ?? []) {
        const match = /\/tx\/(\d+)\/(0x[a-fA-F0-9]+)/.exec(embed);
        if (match) return { chainId: Number(match[1]), hash: match[2] };
    }
    return null;
}

export const SwapQuoteNotificationItem = memo<SwapQuoteNotificationItemProps>(function SwapQuoteNotificationItem({
    notification,
}) {
    const router = useRouter();
    const { user, text, embeds, target_id, chain_id } = notification.data;
    const userName = user?.display_name;

    const txFromEmbeds = useMemo(() => parseSwapTxFromEmbeds(embeds), [embeds]);
    const chainId = chain_id ?? txFromEmbeds?.chainId;
    // `target_id` is the quoted swap's tx hash; the embed URL is the fallback.
    const hash = target_id || txFromEmbeds?.hash;

    // Shares the transaction-detail cache key, so the tx page and this row reuse one fetch.
    const { data: activity } = useQuery({
        queryKey: ['swap-detail', hash, chainId, false, false],
        queryFn: () => getSwapActivityByHash(hash!, chainId!, { waitForToken: false }),
        enabled: !!hash && !!chainId,
    });

    const handleClick = useCallback(() => {
        if (!hash || !chainId) return;
        router.push(resolveTxPageUrl(hash, chainId, activity ?? null));
    }, [router, hash, chainId, activity]);

    if (!userName) return null;

    return (
        <UnifiedNotificationBase
            user={user}
            userLink={getProfileUrl({ source: Source.Firefly, profileId: user.account_id })}
            timestamp={notification.timestamp}
            icon={<MessagesIcon className="text-secondary" width={24} height={24} />}
            title={
                <Trans>
                    <span className="font-bold">{userName}</span> quoted your <strong>transaction</strong>
                </Trans>
            }
            onClick={handleClick}
            isClickable={!!hash && !!chainId}
        >
            {text ? (
                <p className="mt-1.5 line-clamp-3 whitespace-pre-wrap text-base leading-5 text-main">{text}</p>
            ) : null}
            {activity ? (
                <div className="mt-1.5">
                    <SwapOperationDescription activity={activity} />
                </div>
            ) : null}
        </UnifiedNotificationBase>
    );
});

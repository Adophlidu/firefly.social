'use client';

import { useRouter } from '@bprogress/next';
import { type SocialSource, Source } from '@dimensiondev/enums';
import { ChatIcon } from '@dimensiondev/icons/ChatIcon';
import { Trans } from '@lingui/react/macro';
import { useQuery } from '@tanstack/react-query';
import { memo, useCallback, useMemo } from 'react';

import { getPostDetailQuery } from '#/app/[locale]/(normal)/(detail)/post/[source]/[id]/(detail)/query.js';
import { PostActions } from '#/components/Actions/PostActions.js';
import { SwapOperationDescription } from '#/components/Notification/SwapOperationDescription.js';
import { UnifiedNotificationBase } from '#/components/Notification/UnifiedNotificationItem.js';
import { SocialSourceIcon } from '#/components/SocialSourceIcon.js';
import { getProfileUrl } from '#/helpers/getProfileUrl.js';
import { resolveTxPageUrl } from '#/helpers/resolveTxPageUrl.js';
import { stopPropagation } from '#/helpers/stopEvent.js';
import { getSwapActivityByHash } from '#/providers/firefly/endpoint/getSwapActivityByHash.js';
import type { SwapActivity, SwapQuoteNotification } from '#/providers/types/Firefly.js';

interface SwapQuoteNotificationItemProps {
    notification: SwapQuoteNotification;
}

/** `platform_post_id` keys → the source whose `getPostById` resolves that copy. */
const PLATFORM_SOURCES: Record<string, SocialSource> = {
    twitter: Source.Twitter,
    farcaster: Source.Farcaster,
    lens: Source.Lens,
};

/**
 * The quote payload carries no chain id (backend follow-up): resolve the quoted
 * transaction from the `/tx/:chainId/:hash` URL — the v1 payload lists it in
 * `embeds`, the v2 row embeds it in the `post_body` — and fall back to hiding
 * the operation pill when neither is available.
 */
function parseSwapTxFromUrls(urls: Array<string | undefined>): { chainId: number; hash: string } | null {
    for (const url of urls) {
        if (!url) continue;
        const match = /\/tx\/(\d+)\/(0x[a-fA-F0-9]+)/.exec(url);
        if (match) return { chainId: Number(match[1]), hash: match[2] };
    }

    return null;
}

interface SwapQuoteRowProps {
    notification: SwapQuoteNotification;
    activity: SwapActivity | null | undefined;
    onClick: () => void;
    isClickable: boolean;
    /** Identifies the platform copy this row represents; absent on unsplit rows. */
    source?: SocialSource;
    /** The platform post id to resolve the interaction bar from. */
    actionsPostId?: string;
}

/**
 * One quote row. Rows without a platform copy render as before; a platform row
 * additionally shows the platform badge and a `PostActions` bar acting on that
 * platform's copy of the quote (degrades to no bar while it loads or fails).
 */
const SwapQuoteRow = memo(function SwapQuoteRow({
    notification,
    activity,
    onClick,
    isClickable,
    source,
    actionsPostId,
}: SwapQuoteRowProps) {
    const { user, text, post_body } = notification.data;
    const userName = user?.display_name;

    // Shares the post-detail cache key, so the post page and this bar reuse one
    // fetch. Rows without a platform copy skip the query entirely.
    const { data: post } = useQuery(
        source && actionsPostId
            ? getPostDetailQuery(source, actionsPostId)
            : { queryKey: ['swap-quote-row', notification.notificationId], enabled: false },
    );

    if (!userName) return null;

    return (
        <UnifiedNotificationBase
            user={user}
            userLink={getProfileUrl({ source: Source.Firefly, profileId: user.account_id })}
            timestamp={notification.timestamp}
            icon={<ChatIcon className="text-secondary" width={24} height={24} />}
            sourceIcon={source ? <SocialSourceIcon mono source={source} className="text-second" /> : undefined}
            title={
                <Trans>
                    <span className="font-bold">{userName}</span> quoted your <strong>transaction</strong>
                </Trans>
            }
            onClick={onClick}
            isClickable={isClickable}
        >
            {text || post_body ? (
                <p className="mt-1.5 line-clamp-3 whitespace-pre-wrap text-base leading-5 text-main">
                    {text || post_body}
                </p>
            ) : null}
            {activity ? (
                <div className="mt-1.5">
                    <SwapOperationDescription activity={activity} />
                </div>
            ) : null}
            {post ? (
                <div className="mt-1" onClick={stopPropagation}>
                    <PostActions post={post} disablePadding />
                </div>
            ) : null}
        </UnifiedNotificationBase>
    );
});

export const SwapQuoteNotificationItem = memo<SwapQuoteNotificationItemProps>(function SwapQuoteNotificationItem({
    notification,
}) {
    const router = useRouter();
    const { post_body, embeds, target_id, chain_id, platform_post_id, platform_posts, swap } = notification.data;

    const txFromUrls = useMemo(
        () => parseSwapTxFromUrls([...(embeds ?? []), ...(post_body ? [post_body] : [])]),
        [embeds, post_body],
    );
    const chainId = chain_id ?? swap?.chain_id ?? txFromUrls?.chainId;
    // `target_id` is the quoted swap's tx hash on the legacy shape; the
    // server-attached swap record and the embed/post URLs are the fallbacks.
    const hash = target_id || swap?.hash || txFromUrls?.hash;

    // v2 rows carry the swap feed record server-side; fetch only without it.
    // The fetch shares the transaction-detail cache key, so the tx page and
    // this row reuse one request.
    const { data: fetched } = useQuery({
        queryKey: ['swap-detail', hash, chainId, false, false],
        queryFn: () => getSwapActivityByHash(hash!, chainId!, { waitForToken: false }),
        enabled: !swap && !!hash && !!chainId,
    });
    const activity = swap ?? fetched;

    const handleClick = useCallback(() => {
        if (!hash || !chainId) return;
        router.push(resolveTxPageUrl(hash, chainId, activity ?? null));
    }, [router, hash, chainId, activity]);

    // One row per platform the quote was cross-posted to, each with its own
    // interaction bar. v2 rows carry the bounded `platform_posts` list; the
    // raw map is the legacy fallback. Rows with neither keep the single
    // legacy rendering.
    const platformRows = useMemo(() => {
        const fromPosts = (platform_posts ?? []).flatMap((post) => {
            const source = PLATFORM_SOURCES[post.platform];
            return source && post.post_id ? [{ source, postId: post.post_id }] : [];
        });
        if (fromPosts.length > 0) return fromPosts;
        return Object.entries(platform_post_id ?? {}).flatMap(([platform, postId]) => {
            const source = PLATFORM_SOURCES[platform];
            return source && postId ? [{ source, postId }] : [];
        });
    }, [platform_posts, platform_post_id]);

    if (platformRows.length === 0) {
        return (
            <SwapQuoteRow
                notification={notification}
                activity={activity}
                onClick={handleClick}
                isClickable={!!hash && !!chainId}
            />
        );
    }

    return (
        <>
            {platformRows.map((row) => (
                <SwapQuoteRow
                    key={`${notification.notificationId}-${row.source}`}
                    notification={notification}
                    activity={activity}
                    onClick={handleClick}
                    isClickable={!!hash && !!chainId}
                    source={row.source}
                    actionsPostId={row.postId}
                />
            ))}
        </>
    );
});

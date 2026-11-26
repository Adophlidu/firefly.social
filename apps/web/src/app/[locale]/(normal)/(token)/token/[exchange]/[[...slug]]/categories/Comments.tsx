'use client';

import { Loading } from '@dimensiondev/ui/Loading';
import { t } from '@lingui/core/macro';
import { useSuspenseQuery } from '@tanstack/react-query';
import { memo, Suspense, useCallback, useMemo } from 'react';

import { OrbCommentsSection } from '#/components/Posts/OrbCommentsSection.js';
import { TokenPositionBadge } from '#/components/Posts/TokenPositionBadge.js';
import { openCommentCompose } from '#/controllers/openOrbCommentCompose.js';
import { enqueueErrorMessage } from '#/helpers/enqueueMessage.js';
import {
    buildLtp1TokenCommentPayload,
    fireflyPositionAttribute,
    ltp1AssetDigestTag,
    type Ltp1TokenPageAssets,
} from '#/helpers/ltp1.js';
import type { Ltp1Context } from '#/helpers/ltp1Contexts.js';
import { ltp1TokenDigestTags, ltp1TokenQueryFilter, ltp1TokenSymbolQueryFilter } from '#/helpers/ltp1Queries.js';
import { isTakeAboutTokenAssets } from '#/helpers/ltp1Takes.js';
import { useLtp1TokenPageAssets } from '#/hooks/useTokenPageCategories.js';
import { useTokenReplyPosition } from '#/hooks/useTokenReplyPosition.js';
import type { CoinGeckoToken } from '#/providers/types/CoinGecko.js';
import type { Post } from '#/providers/types/SocialMedia.js';

interface Props {
    token: CoinGeckoToken;
}

/**
 * The token page Comments tab: the asset-scoped Orb (LTP-1) feed — asset posts
 * plus swaps on either side of the token — plus the token holding pill on comments whose
 * author holds the token. The FF wallet's balance is snapshotted at comment
 * time (see `useTokenReplyPosition`); the tab itself only renders when the
 * page resolves a full LTP-1 asset identity (see `useTokenPageCategories`).
 * Without a selected chain a multi-chain coin lists the Takes about it on every
 * chain, through its symbol labels plus an asset id check.
 */
export const Comments = memo<Props>(function Comments({ token }) {
    const pageAssets = useLtp1TokenPageAssets(token);
    if (!pageAssets) return null; // the tab list gated on this; a param flip can unresolve it
    return (
        <Suspense fallback={<Loading />}>
            <CommentsSection token={token} pageAssets={pageAssets} />
        </Suspense>
    );
});

const CommentsSection = memo(function CommentsSection({
    token,
    pageAssets,
}: {
    token: CoinGeckoToken;
    pageAssets: Ltp1TokenPageAssets;
}) {
    const { asset, assets } = pageAssets;
    const position = useTokenReplyPosition(token, asset);

    // SHA-256 via Web Crypto; the digest is deterministic per assetId, so cache
    // it forever instead of re-hashing on every visit.
    const { data: digestTag } = useSuspenseQuery({
        queryKey: ['ltp1-asset-digest', asset.assetId],
        queryFn: () => ltp1AssetDigestTag(asset.assetId),
        staleTime: Number.POSITIVE_INFINITY,
        gcTime: Number.POSITIVE_INFINITY,
    });

    // Replies carry the replier's position snapshot only — no LTP-1 tags — so a
    // reply never matches the asset's tag query and always nests under its parent.
    const replyComposeOptions = useMemo(
        () => ({
            lpt1Tags: [],
            lpt1Attributes: position ? [fireflyPositionAttribute(position)] : undefined,
            lockThread: true,
            useFireflyLensAccount: true,
        }),
        [position],
    );

    const assetIds = useMemo(() => assets.map((item) => item.assetId), [assets]);
    const isMultiAsset = assetIds.length > 1;
    const target = useMemo(() => ({ type: 'token' as const, assetId: asset.assetId, assetIds }), [asset, assetIds]);
    // A symbol label is not an identity: keep Takes naming one of the page's assets,
    // and other posts only when they carry the publishing asset's digest tags.
    const acceptPost = useCallback(
        (post: Post, context: Ltp1Context | null) =>
            context
                ? isTakeAboutTokenAssets(context, assetIds)
                : !!post.metadata.tags?.some((tag) => ltp1TokenDigestTags(digestTag).includes(tag)),
        [assetIds, digestTag],
    );

    return (
        <Suspense fallback={<Loading />}>
            <OrbCommentsSection
                queryFilter={
                    isMultiAsset && token.symbol
                        ? ltp1TokenSymbolQueryFilter(token.symbol, digestTag)
                        : ltp1TokenQueryFilter(digestTag)
                }
                queryScopeKey={isMultiAsset ? `token:${token.id}:all` : `token:${asset.assetId}`}
                openCompose={() => {
                    // The digest comes from the cached query, so this promise
                    // resolves immediately — kept async for the builder's shape.
                    // The builder throws on tag sets the protocol would reject.
                    buildLtp1TokenCommentPayload({ asset, position, digestTag })
                        .then((payload) => openCommentCompose({ ...payload, channel: null }))
                        .catch((error) => enqueueErrorMessage(t`Something went wrong. Please try again.`, { error }));
                }}
                renderBadge={(post) => <TokenPositionBadge post={post} />}
                target={target}
                acceptPost={isMultiAsset ? acceptPost : undefined}
                filterSurface="token"
                replyComposeOptions={() => replyComposeOptions}
            />
        </Suspense>
    );
});

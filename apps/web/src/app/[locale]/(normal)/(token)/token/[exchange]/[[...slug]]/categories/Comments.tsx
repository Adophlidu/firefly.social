'use client';

import { Loading } from '@dimensiondev/ui/Loading';
import { t } from '@lingui/core/macro';
import { useSuspenseQuery } from '@tanstack/react-query';
import { memo, Suspense, useMemo } from 'react';

import { OrbCommentsSection } from '#/components/Posts/OrbCommentsSection.js';
import { TokenPositionBadge } from '#/components/Posts/TokenPositionBadge.js';
import { openCommentCompose } from '#/controllers/openOrbCommentCompose.js';
import { enqueueErrorMessage } from '#/helpers/enqueueMessage.js';
import {
    buildLtp1TokenCommentPayload,
    fireflyPositionAttribute,
    ltp1AssetDigestTag,
    type Ltp1ResolvedTokenAsset,
} from '#/helpers/ltp1.js';
import { ltp1TokenQueryFilter } from '#/helpers/ltp1Queries.js';
import { useLtp1TokenAsset } from '#/hooks/useTokenPageCategories.js';
import { useTokenReplyPosition } from '#/hooks/useTokenReplyPosition.js';
import type { CoinGeckoToken } from '#/providers/types/CoinGecko.js';

interface Props {
    token: CoinGeckoToken;
}

/**
 * The token page Comments tab: the asset-scoped Orb (LTP-1) feed — asset posts
 * plus swaps on either side of the token — plus the token holding pill on comments whose
 * author holds the token. The FF wallet's balance is snapshotted at comment
 * time (see `useTokenReplyPosition`); the tab itself only renders when the
 * page resolves a full LTP-1 asset identity (see `useTokenPageCategories`).
 */
export const Comments = memo<Props>(function Comments({ token }) {
    const asset = useLtp1TokenAsset(token);
    if (!asset) return null; // the tab list gated on this; a param flip can unresolve it
    return (
        <Suspense fallback={<Loading />}>
            <CommentsSection token={token} asset={asset} />
        </Suspense>
    );
});

const CommentsSection = memo(function CommentsSection({
    token,
    asset,
}: {
    token: CoinGeckoToken;
    asset: Ltp1ResolvedTokenAsset;
}) {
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

    return (
        <Suspense fallback={<Loading />}>
            <OrbCommentsSection
                queryFilter={ltp1TokenQueryFilter(digestTag)}
                queryScopeKey={`token:${asset.assetId}`}
                openCompose={() => {
                    // The digest comes from the cached query, so this promise
                    // resolves immediately — kept async for the builder's shape.
                    // The builder throws on tag sets the protocol would reject.
                    buildLtp1TokenCommentPayload({ asset, position, digestTag })
                        .then((payload) => openCommentCompose({ ...payload, channel: null }))
                        .catch((error) => enqueueErrorMessage(t`Something went wrong. Please try again.`, { error }));
                }}
                renderBadge={(post) => <TokenPositionBadge post={post} />}
                target={{ type: 'token', assetId: asset.assetId }}
                filterSurface="token"
                replyComposeOptions={() => replyComposeOptions}
            />
        </Suspense>
    );
});

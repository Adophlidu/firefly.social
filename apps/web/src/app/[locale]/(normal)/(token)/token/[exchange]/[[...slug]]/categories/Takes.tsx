'use client';

import { Loading } from '@dimensiondev/ui/Loading';
import { t } from '@lingui/core/macro';
import { memo, Suspense, useCallback, useMemo } from 'react';

import { buildTakeReplyOptions } from '#/components/Takes/takeActions.js';
import { TakesSurface } from '#/components/Takes/TakesSurface.js';
import { buildTakeComposeProps } from '#/controllers/openTakeCompose.js';
import { enqueueErrorMessage } from '#/helpers/enqueueMessage.js';
import type { Ltp1TokenPageAssets } from '#/helpers/ltp1/assets.js';
import { ltp1AssetDigestTag } from '#/helpers/ltp1/protocol.js';
import { ltp1TokenDigestTags, ltp1TokenQueryFilter, ltp1TokenSymbolQueryFilter } from '#/helpers/ltp1/queries.js';
import { isTakeAboutTokenAssets, type TakeListItem } from '#/helpers/takes/take.js';
import { buildLtp1TokenTakePayload } from '#/helpers/takes/takePayloads.js';
import { useLtp1TokenPageAssets } from '#/hooks/useTokenPageCategories.js';
import { useTokenReplyPosition } from '#/hooks/useTokenReplyPosition.js';
import type { CoinGeckoToken } from '#/providers/types/CoinGecko.js';

interface Props {
    token: CoinGeckoToken;
}

/**
 * The token page Takes surface: the asset-scoped Take (LTP-1) feed — asset posts
 * plus swaps on either side of the token — plus the token holding pill on comments whose
 * author holds the token. The FF wallet's balance is snapshotted at comment
 * time (see `useTokenReplyPosition`); the tab itself only renders when the
 * page resolves a full LTP-1 asset identity (see `useTokenPageCategories`).
 * Without a selected chain a multi-chain coin lists the Takes about it on every
 * chain, through its symbol labels plus an asset id check.
 */
export const Takes = memo<Props>(function Takes({ token }) {
    const pageAssets = useLtp1TokenPageAssets(token);
    if (!pageAssets) return null; // the tab list gated on this; a param flip can unresolve it
    return (
        <Suspense fallback={<Loading />}>
            <TakesSection token={token} pageAssets={pageAssets} />
        </Suspense>
    );
});

const TakesSection = memo(function TakesSection({
    token,
    pageAssets,
}: {
    token: CoinGeckoToken;
    pageAssets: Ltp1TokenPageAssets;
}) {
    const { asset, assets } = pageAssets;
    const position = useTokenReplyPosition(token, asset);

    const digestTag = useMemo(() => ltp1AssetDigestTag(asset.assetId), [asset.assetId]);

    // Replies carry the replier's position snapshot only — no LTP-1 tags — so a
    // reply never matches the asset's tag query and always nests under its parent.
    const replyComposeOptions = useMemo(() => buildTakeReplyOptions(position), [position]);

    const assetIds = useMemo(() => assets.map((item) => item.assetId), [assets]);
    const isMultiAsset = assetIds.length > 1;
    const target = useMemo(
        () => ({ type: 'token' as const, assetId: asset.assetId, assetIds, symbol: asset.symbol }),
        [asset, assetIds],
    );
    // A symbol label is not an identity: keep Takes naming one of the page's assets,
    // and other posts only when they carry the publishing asset's digest tags.
    const acceptItem = useCallback(
        (item: TakeListItem) =>
            item.kind === 'take'
                ? isTakeAboutTokenAssets(item.context, assetIds)
                : !!item.post.metadata.tags?.some((tag) => ltp1TokenDigestTags(digestTag).includes(tag)),
        [assetIds, digestTag],
    );

    const queryFilter = useMemo(
        () =>
            isMultiAsset && token.symbol
                ? ltp1TokenSymbolQueryFilter(token.symbol, digestTag)
                : ltp1TokenQueryFilter(digestTag),
        [isMultiAsset, token.symbol, digestTag],
    );

    return (
        <Suspense fallback={<Loading />}>
            <TakesSurface
                queryFilter={queryFilter}
                queryScopeKey={isMultiAsset ? `token:${token.id}:all` : `token:${asset.assetId}`}
                resolveComposeProps={() => {
                    // The builder throws on tag sets the protocol would reject.
                    try {
                        return buildTakeComposeProps({
                            ...buildLtp1TokenTakePayload({ asset, position, digestTag }),
                            channel: null,
                        });
                    } catch (error) {
                        enqueueErrorMessage(t`Something went wrong. Please try again.`, { error });
                        return null;
                    }
                }}
                target={target}
                acceptItem={isMultiAsset ? acceptItem : undefined}
                filterSurface="token"
                replyComposeOptions={replyComposeOptions}
            />
        </Suspense>
    );
});

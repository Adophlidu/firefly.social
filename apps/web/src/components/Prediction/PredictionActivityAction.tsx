import { PredictionPlatform, Source } from '@dimensiondev/enums';
import { useQueryClient } from '@tanstack/react-query';
import { memo, useCallback, useMemo } from 'react';
import type { Address } from 'viem';

import { Bookmark } from '#/components/Actions/Bookmark.js';
import { LikeButton } from '#/components/Actions/LikeButton.js';
import { ShareAction } from '#/components/Actions/ShareAction.js';
import { TakeButton } from '#/components/Actions/TakeButton.js';
import { getActivityShareImagePayload } from '#/components/Prediction/getPolymarketSharePayload.js';
import { Tips } from '#/components/Tips/index.js';
import { FEATURE_FLAGS } from '#/constants/featureFlags.js';
import { buildLtp1PolymarketTradePayload } from '#/helpers/ltp1/producers/polymarket.js';
import { RouteResolver } from '#/helpers/RouteResolver.js';
import { resolvePredictionTakeEventSlug, toLtp1PolymarketTradeInput } from '#/helpers/takes/activityTakes.js';
import { canonicalBetsEventBySlugQueryOptions } from '#/hooks/prediction/useBetsEventBySlug.js';
import { useFireflyIdentity } from '#/hooks/useFireflyIdentity.js';
import { useShareUrl } from '#/hooks/useShareUrl.js';
import { useShortShareUrl } from '#/hooks/useShortShareUrl.js';
import { useTogglePredictionBookmark } from '#/hooks/useTogglePredictionBookmark.js';
import type { BetsActivity } from '#/providers/types/Firefly.js';

interface PredictionActivityActionProps {
    activity: BetsActivity;
}

export const PredictionActivityAction = memo<PredictionActivityActionProps>(function PredictionActivityAction({
    activity,
}) {
    const walletAddress = activity.wallet || activity.proxyWallet || activity.owner;
    const identity = useFireflyIdentity(Source.Wallet, walletAddress as Address);
    const { mutate: toggleBookmark, isPending: isBookmarkPending } = useTogglePredictionBookmark();

    const { hasBookmarked, has_bookmarked } = activity;

    const basePolymarketUrl = activity.topicId
        ? RouteResolver.betsEventDetail(activity.platform, activity.topicId, {
              multiple: activity.isMutil === 1,
              appendRoot: true,
          })
        : (activity.url ?? '');
    const polymarketUrl = useShareUrl(basePolymarketUrl);
    const { register } = useShortShareUrl(polymarketUrl);

    const shareImage = useMemo(() => {
        if (activity.platform !== PredictionPlatform.Polymarket || !polymarketUrl) return null;
        return getActivityShareImagePayload(activity, polymarketUrl);
    }, [activity, polymarketUrl]);

    const handleBookmark = useCallback(() => {
        toggleBookmark(activity);
    }, [toggleBookmark, activity]);

    const queryClient = useQueryClient();
    const takeEventSlug = FEATURE_FLAGS.takes ? resolvePredictionTakeEventSlug(activity) : null;
    // The feed item has the event slug but not the numeric event id the Take context needs.
    const buildTakePayload = useCallback(async () => {
        // The source-language event: its title is written on-chain and read in every language.
        const event = await queryClient.fetchQuery(canonicalBetsEventBySlugQueryOptions(takeEventSlug ?? undefined));
        const input = event ? toLtp1PolymarketTradeInput(activity, event) : null;
        if (!input) throw new Error(`No Polymarket event resolved for "${takeEventSlug}"`);
        return buildLtp1PolymarketTradePayload(input);
    }, [queryClient, takeEventSlug, activity]);

    return (
        <div className="mt-3 flex items-center justify-between text-second">
            <div className="flex items-center gap-1">
                {takeEventSlug ? <TakeButton buildPayload={buildTakePayload} /> : null}
                <LikeButton type={Source.Prediction} data={activity} />
            </div>

            <div className="flex items-center gap-2">
                <Bookmark
                    hasBookmarked={hasBookmarked || has_bookmarked}
                    onClick={handleBookmark}
                    hiddenCount
                    loading={isBookmarkPending}
                />

                <Tips
                    identity={identity}
                    handle={activity.displayInfo?.handle}
                    className="inline-flex size-7 items-center justify-center rounded-full hover:bg-fireflyBrand/[.20]"
                    pureWallet
                />
                <ShareAction cellType="Prediction" link={polymarketUrl} shareImage={shareImage} register={register} />
            </div>
        </div>
    );
});

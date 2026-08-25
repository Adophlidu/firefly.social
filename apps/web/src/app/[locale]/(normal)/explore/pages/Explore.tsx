'use client';

import type { SocialSource } from '@dimensiondev/enums';
import { ExploreType, TrendingType } from '@dimensiondev/enums';
import { safeUnreachable } from '@dimensiondev/utils/unreachable';
import { Suspense } from 'react';

import { ChannelList } from '#/components/Channel/ChannelList.js';
import { ExploreListSkeleton } from '#/components/Explores/ExploreListSkeleton.js';
import { PredictionList } from '#/components/PredictionList.js';
import { SuggestedFollowUsersList } from '#/components/SuggestedFollows/SuggestedFollowUsersList.js';
import { TokenTrendingList } from '#/components/TokenTrendingList.js';

interface Props {
    source: string;
    type: ExploreType;
}

export function ExplorePage({ source, type }: Props) {
    switch (type) {
        case ExploreType.TopProfiles:
            return <SuggestedFollowUsersList source={source as SocialSource} />;
        case ExploreType.TopChannels:
            return <ChannelList source={source as SocialSource} />;
        case ExploreType.CryptoTrends: {
            const sourceAsTrendingType = source as TrendingType;

            switch (sourceAsTrendingType) {
                case TrendingType.Trending:
                    return <TokenTrendingList type={sourceAsTrendingType} />;
                case TrendingType.Stocks:
                case TrendingType.Newest:
                case TrendingType.TopSearches:
                    return <TokenTrendingList type={sourceAsTrendingType} />;
                default:
                    safeUnreachable(sourceAsTrendingType);
                    return null;
            }
        }
        case ExploreType.Projects:
        case ExploreType.TruthSocial:
            return null;
        case ExploreType.Prediction:
            return (
                <Suspense fallback={<ExploreListSkeleton />}>
                    <PredictionList source={source} />
                </Suspense>
            );
        default:
            safeUnreachable(type);
            return null;
    }
}

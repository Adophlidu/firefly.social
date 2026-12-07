'use client';

import { SearchType } from '@dimensiondev/enums';
import { safeUnreachable } from '@dimensiondev/utils/unreachable';
import { use } from 'react';

import { SearchChannelContent } from '#/app/[locale]/(normal)/(search)/search/[...slug]/pages/SearchChannelContent.js';
import { SearchCommunityContent } from '#/app/[locale]/(normal)/(search)/search/[...slug]/pages/SearchCommunityContent.js';
import { SearchPostContent } from '#/app/[locale]/(normal)/(search)/search/[...slug]/pages/SearchPostContent.js';
import { SearchPredictionContent } from '#/app/[locale]/(normal)/(search)/search/[...slug]/pages/SearchPredictionContent.js';
import { SearchProfileContent } from '#/app/[locale]/(normal)/(search)/search/[...slug]/pages/SearchProfileContent.js';
import { SearchTokenContent } from '#/app/[locale]/(normal)/(search)/search/[...slug]/pages/SearchTokenContent.js';
import { useSearchResultState } from '#/store/useSearchStore.js';

interface Props {
    params: Promise<{ slug: string[] }>;
}

export default function Page(props: Props) {
    const { slug } = use(props.params);
    const { searchKeyword, searchType, source, clubType, eventsStatus } = useSearchResultState(slug);

    switch (searchType) {
        case SearchType.Profiles:
            return <SearchProfileContent searchKeyword={searchKeyword} searchType={searchType} source={source} />;
        case SearchType.Posts:
            return <SearchPostContent searchKeyword={searchKeyword} searchType={searchType} source={source} />;
        case SearchType.Channels:
            return <SearchChannelContent searchKeyword={searchKeyword} searchType={searchType} source={source} />;
        case SearchType.Tokens:
            return <SearchTokenContent searchKeyword={searchKeyword} />;
        case SearchType.Clubs:
            return (
                <SearchCommunityContent
                    searchKeyword={searchKeyword}
                    searchType={searchType}
                    source={source}
                    clubType={clubType}
                />
            );
        case SearchType.Prediction:
            return (
                <SearchPredictionContent searchKeyword={searchKeyword} source={source} eventsStatus={eventsStatus} />
            );
        default:
            safeUnreachable(searchType);
            return null;
    }
}

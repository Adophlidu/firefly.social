'use client';

import { ClubType } from '@dimensiondev/enums';
import { safeUnreachable } from '@dimensiondev/utils/unreachable';

import { SearchChannelContent } from '#/app/[locale]/(normal)/(search)/search/[...slug]/pages/SearchChannelContent.js';
import type { SearchResultState } from '#/store/useSearchStore.js';

type Props = Pick<SearchResultState, 'searchKeyword' | 'searchType' | 'source' | 'clubType'>;

export function SearchCommunityContent({ clubType, ...props }: Props) {
    switch (clubType) {
        case ClubType.BskyFeed:
        case ClubType.FarcasterChannel:
        case ClubType.LensGroup:
            return <SearchChannelContent {...props} />;
        default:
            safeUnreachable(clubType);
            return null;
    }
}

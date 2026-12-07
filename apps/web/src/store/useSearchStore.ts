import { useRouter } from '@bprogress/next';
import { ClubType, SearchType, Source } from '@dimensiondev/enums';
import { isRoutePathname } from '@dimensiondev/utils/isRoutePathname';
import { safeUnreachable } from '@dimensiondev/utils/unreachable';
import { isEqual } from 'lodash-es';
import { useSearchParams } from 'next/navigation.js';
import { useCallback, useState } from 'react';
import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';

import { usePathname } from '#/esm/navigation.js';
import { createSelectors } from '#/helpers/createSelector.js';
import { resolveSearchUrl } from '#/helpers/resolveSearchUrl.js';
import { resolveSourceFromUrl } from '#/helpers/resolveSource.js';
import {
    isSearchPredictionEventStatus,
    SEARCH_PREDICTION_EVENT_STATUS_PARAM,
    useSearchPredictionEventStatus,
} from '#/store/useSearchPredictionFilterStore.js';

interface SearchTypeState {
    source: Source | undefined;
    searchType: SearchType | undefined;
    clubType: ClubType | undefined;
    updateSearchType: (type: SearchType) => void;
    updateSource: (source: Source) => void;
    updateClubType: (clubType: ClubType) => void;
}

const useSearchStateBase = create<SearchTypeState, [['zustand/immer', never]]>(
    immer((set) => ({
        searchType: undefined,
        source: undefined,
        clubType: undefined,
        updateSearchType: (type: SearchType) =>
            set((state) => {
                state.searchType = type;
            }),
        updateSource: (source: Source) =>
            set((state) => {
                state.source = source;
            }),
        updateClubType: (clubType: ClubType) =>
            set((state) => {
                state.clubType = clubType;
            }),
    })),
);

const useStore = createSelectors(useSearchStateBase);

function resolveSourceFromClubType(clubType: ClubType) {
    switch (clubType) {
        case ClubType.BskyFeed:
            return Source.Bsky;
        case ClubType.FarcasterChannel:
            return Source.Farcaster;
        case ClubType.LensGroup:
            return Source.Lens;
        default:
            safeUnreachable(clubType);
            return undefined;
    }
}

function getPathParams(path: string):
    | {
          source?: Source;
          searchType?: SearchType;
          clubType?: ClubType;
      }
    | undefined {
    const pathArray = path.split('/');

    if (isRoutePathname(path, '/search/:type', true)) {
        return {
            source: Source.Twitter,
            searchType: pathArray[2] as SearchType,
            clubType: undefined,
        };
    }

    if (isRoutePathname(path, '/search/:source/:type', true)) {
        if (pathArray[2] === SearchType.Clubs) {
            return {
                source: resolveSourceFromClubType(pathArray[3] as ClubType),
                searchType: SearchType.Clubs,
                clubType: pathArray[3] as ClubType,
            };
        }
        return {
            source: resolveSourceFromUrl(pathArray[2]),
            searchType: pathArray[3] as SearchType,
            clubType: undefined,
        };
    }

    return;
}

export interface SearchState {
    type?: SearchType;
    q?: string;
    clubType?: ClubType;
    source?: Source;
}

export function useSearchStateStore() {
    const params = useSearchParams();
    const router = useRouter();
    const pathname = usePathname();
    const { source, searchType, clubType, updateSearchType, updateClubType } = useStore();

    const pathParams = getPathParams(pathname);
    const currentSource = pathParams?.source || source || Source.Twitter;
    const currentType = pathParams?.searchType || searchType || SearchType.Posts;
    const currentClubType = pathParams?.clubType || clubType || ClubType.FarcasterChannel;

    const updateState = useCallback(
        (state: SearchState, replace?: boolean) => {
            const newQuery = state.q || params.get('q');
            const newType = state.type || currentType;
            const newClubType = state.clubType || currentClubType;
            const resolvedSource = state.source || currentSource;
            const eventsStatus = params.get(SEARCH_PREDICTION_EVENT_STATUS_PARAM);

            updateSearchType(newType);
            updateClubType(newClubType);

            // search input is empty
            if (!newQuery) return;

            const url = resolveSearchUrl(newQuery, newType, resolvedSource, newClubType, {
                eventsStatus:
                    newType === SearchType.Prediction && isSearchPredictionEventStatus(eventsStatus)
                        ? eventsStatus
                        : undefined,
            });
            if (replace) router.replace(url);
            else router.push(url);
        },
        [params, router, currentSource, currentType, currentClubType, updateSearchType, updateClubType],
    );

    return {
        // use ?? means '' is valid value, it was used when clear the search input
        searchKeyword: params.get('q') || '',
        searchType: currentType,
        source: currentSource,
        clubType: currentClubType,
        updateState,
        updateSearchType,
    };
}

/**
 * The search state for one results page, held still while another page is on screen.
 *
 * Next keeps a page the user left in a hidden `<Activity>`, and the navigation hooks of that hidden
 * page follow the address bar. Read live, a hidden results page would see another search (or none),
 * drop its list and build a new one on the way back, losing where the reader was. Next keeps one
 * results page per slug (`/search/users` and `/search/x/posts` are two, a new `q` is not), so the
 * page is on screen only when the pathname is its own. `slug` must come from the page's `params`
 * prop, which does not follow the address bar.
 * Controls outside the results (search bar, tabs) keep reading the live state.
 */
export function useSearchResultState(slug: string[]) {
    const pathname = usePathname();
    const { searchKeyword, searchType, source, clubType } = useSearchStateStore();
    const [eventsStatus] = useSearchPredictionEventStatus();

    const live = { searchKeyword, searchType, source, clubType, eventsStatus };
    const [kept, setKept] = useState(live);

    if (!isRoutePathname(pathname, `/search/${slug.join('/')}`, true)) return kept;
    if (!isEqual(kept, live)) setKept(live);
    return live;
}

export type SearchResultState = ReturnType<typeof useSearchResultState>;

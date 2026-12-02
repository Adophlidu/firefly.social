'use client';

import type { Source } from '@dimensiondev/enums';
import { PageRoute, SearchType } from '@dimensiondev/enums';
import { useDebouncedValue } from '@dimensiondev/hooks/useDebouncedValue';
import { SearchIcon } from '@dimensiondev/icons/SearchIcon';
import { ClearButton } from '@dimensiondev/ui/ClearButton';
import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { cn } from '@dimensiondev/utils/cn';
import { isRoutePathname } from '@dimensiondev/utils/isRoutePathname';
import { isValidAddress } from '@dimensiondev/web3/utils/isValidAddress';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';

import { Link } from '#/components/Link.js';
import { SuggestProfileList } from '#/components/Search/SuggestProfileList.js';
import { SuggestTokenList } from '#/components/Search/SuggestTokenList.js';
import { usePathname } from '#/esm/navigation.js';
import { resolveExploreSearchType } from '#/helpers/resolveExploreSearchType.js';
import { resolveSearchTypeFromQuery } from '#/helpers/resolveSearchTypeFromQuery.js';
import { resolveSearchUrl } from '#/helpers/resolveSearchUrl.js';
import { resolveSearchUrlType, SearchUrlKind } from '#/helpers/resolveSearchUrlType.js';
import { useSearchHistoryStateStore } from '#/store/useSearchHistoryStore.js';
import {
    type SearchPredictionEventStatus,
    useSearchPredictionEventStatus,
} from '#/store/useSearchPredictionFilterStore.js';
import { type SearchState, useSearchStateStore } from '#/store/useSearchStore.js';

interface SearchRecommendationProps {
    keyword: string;
    fullScreen?: boolean;
    onSearch?: (state: SearchState) => void;
    onSelect?: () => void;
    onClear?: () => void;
}

function fixSearchUrl(
    isBasicSearch: boolean,
    query: string,
    searchType: SearchType,
    source: Source,
    eventsStatus?: SearchPredictionEventStatus,
) {
    // Always check if the query is a URL first
    const urlResult = resolveSearchUrlType(query);
    if (urlResult && urlResult.kind !== SearchUrlKind.FireflyInternal) {
        return resolveSearchUrl(query, urlResult.searchType, urlResult.source, undefined, {
            eventsStatus: urlResult.searchType === SearchType.Prediction ? eventsStatus : undefined,
        });
    }

    // If not a URL, use the original logic
    if (isBasicSearch) {
        return resolveSearchUrl(query, resolveSearchTypeFromQuery(query));
    }

    return resolveSearchUrl(query, searchType, source, undefined, {
        eventsStatus: searchType === SearchType.Prediction ? eventsStatus : undefined,
    });
}

function getSearchUrlForRecord(
    record: string,
    isSearchPage: boolean,
    exploreSearchType: SearchType | undefined,
    searchType: SearchType,
    source: Source,
    eventsStatus?: SearchPredictionEventStatus,
) {
    // Always check if the record is a URL first
    const urlResult = resolveSearchUrlType(record);
    if (urlResult && urlResult.kind !== SearchUrlKind.FireflyInternal) {
        return resolveSearchUrl(record, urlResult.searchType, urlResult.source, undefined, {
            eventsStatus: urlResult.searchType === SearchType.Prediction ? eventsStatus : undefined,
        });
    }

    if (isSearchPage && searchType === SearchType.Prediction) {
        return resolveSearchUrl(record, searchType, source, undefined, { eventsStatus });
    }

    // Resolve the record type from the query itself (e.g. "$mask" -> tokens) so
    // the suggestion always lands on the expected search tab regardless of the
    // current search type in the store.
    if (!isSearchPage) {
        return resolveSearchUrl(record, resolveSearchTypeFromQuery(record, false, exploreSearchType));
    }

    return fixSearchUrl(isSearchPage, record, searchType, source, eventsStatus);
}

export function SearchRecommendation(props: SearchRecommendationProps) {
    const { keyword, fullScreen = false, onSearch, onSelect, onClear } = props;
    const pathname = usePathname();
    const isSearchPage = isRoutePathname(pathname, PageRoute.Search);
    const exploreSearchType = resolveExploreSearchType(pathname);
    const { searchType, source } = useSearchStateStore();
    const [eventStatus] = useSearchPredictionEventStatus();
    const predictionEventsStatus =
        searchType === SearchType.Prediction && eventStatus === 'resolved' ? eventStatus : undefined;

    const { records, addRecord, removeRecord, clearAll } = useSearchHistoryStateStore();

    const debouncedKeyword = useDebouncedValue(keyword, 300);

    if (!records.length && !keyword) return null;

    const containerClasses = cn(
        'max:max-h-[calc(100vh-59px)] absolute -inset-x-px top-10 z-dropdown flex w-full flex-col overflow-auto bg-white dark:border dark:border-line dark:bg-primaryBottom',
        {
            'mt-2 rounded-2xl shadow-[0_4px_30px_0_rgba(0,0,0,0.1)]': !fullScreen,
            'bottom-0 mt-3 h-[calc(100vh-40px)] border-none': fullScreen,
        },
    );

    const isSymbol = debouncedKeyword?.startsWith('$');
    if (keyword) {
        return (
            <div className={containerClasses}>
                <div
                    className="relative mb-4 mt-3 flex cursor-pointer items-center gap-3 px-3 text-left hover:bg-bg"
                    onClick={() =>
                        onSearch?.({
                            q: keyword,
                            type: resolveSearchTypeFromQuery(keyword, false, exploreSearchType),
                        })
                    }
                >
                    <SearchIcon width={20} height={20} className="ml-0.5 shrink-0" />
                    <div className="flex min-w-0 flex-col">
                        <div className="text-sm leading-[18px] text-second">
                            <Trans>
                                Search{' '}
                                <Link
                                    className="relative z-1 text-highlight hover:underline"
                                    href={fixSearchUrl(
                                        false,
                                        keyword,
                                        SearchType.Posts,
                                        source,
                                        predictionEventsStatus,
                                    )}
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        onSearch?.({
                                            q: keyword,
                                            type: SearchType.Posts,
                                        });
                                    }}
                                >
                                    posts
                                </Link>
                                ,{' '}
                                <Link
                                    className="relative z-1 text-highlight hover:underline"
                                    href={fixSearchUrl(
                                        false,
                                        keyword,
                                        SearchType.Profiles,
                                        source,
                                        predictionEventsStatus,
                                    )}
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        onSearch?.({
                                            q: keyword,
                                            type: SearchType.Profiles,
                                        });
                                    }}
                                >
                                    users
                                </Link>
                                ,{' '}
                                <Link
                                    className="relative z-1 text-highlight hover:underline"
                                    href={fixSearchUrl(
                                        false,
                                        keyword,
                                        SearchType.Prediction,
                                        source,
                                        predictionEventsStatus,
                                    )}
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        onSearch?.({
                                            q: keyword,
                                            type: SearchType.Prediction,
                                        });
                                    }}
                                >
                                    predictions
                                </Link>{' '}
                                and{' '}
                                <Link
                                    className="relative z-1 text-highlight hover:underline"
                                    href={fixSearchUrl(
                                        false,
                                        keyword,
                                        SearchType.Tokens,
                                        source,
                                        predictionEventsStatus,
                                    )}
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        onSearch?.({
                                            q: keyword,
                                            type: SearchType.Tokens,
                                        });
                                    }}
                                >
                                    tokens
                                </Link>{' '}
                                by keyword or link
                            </Trans>
                        </div>
                    </div>
                </div>

                {debouncedKeyword && (isSymbol || isValidAddress(debouncedKeyword)) ? (
                    <SuggestTokenList query={debouncedKeyword} onSelect={onSelect} />
                ) : (
                    <SuggestProfileList query={debouncedKeyword} onSelect={onSelect} />
                )}
            </div>
        );
    }

    if (!records.length) return null;
    return (
        <div className={containerClasses}>
            <h2 className="flex p-3 pb-2 text-sm">
                <span className="font-bold text-main">
                    <Trans>Recent</Trans>
                </span>
                <ClickableButton
                    className="ml-auto font-bold text-highlight"
                    onClick={() => {
                        clearAll();
                        onClear?.();
                    }}
                >
                    <Trans>Clear All</Trans>
                </ClickableButton>
            </h2>
            {records.length ? (
                <menu className="my-0">
                    {records.map((record) => (
                        <div className="flex cursor-pointer items-center px-3 hover:bg-bg" key={record}>
                            <Link
                                className="flex min-w-0 flex-1 items-center truncate"
                                href={getSearchUrlForRecord(
                                    record,
                                    isSearchPage,
                                    exploreSearchType,
                                    searchType,
                                    source,
                                    predictionEventsStatus,
                                )}
                                onClick={() => {
                                    // The Link already navigates to the resolved record URL.
                                    // Only re-add the record and close the dropdown here to avoid
                                    // a second, racing router.push via onSearch.
                                    addRecord(record);
                                    onSelect?.();
                                }}
                            >
                                <SearchIcon width={18} height={18} className="shrink-0" />
                                <span className="ml-4 grow truncate py-2 text-main">{record}</span>
                            </Link>
                            <ClearButton
                                size="sm"
                                className="ml-auto text-second"
                                IconProps={{ className: 'text-inherit' }}
                                label={t`Remove`}
                                onClick={() => {
                                    removeRecord(record);
                                }}
                            />
                        </div>
                    ))}
                </menu>
            ) : null}
        </div>
    );
}

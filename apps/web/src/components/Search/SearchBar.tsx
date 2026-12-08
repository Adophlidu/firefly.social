'use client';

import { useRouter } from '@bprogress/next';
import { ExploreType, PageRoute, SearchType } from '@dimensiondev/enums';
import { useOnClickOutside } from '@dimensiondev/hooks/useOnClickOutside';
import { SearchIcon } from '@dimensiondev/icons/SearchIcon';
import { BackButton } from '@dimensiondev/ui/BackButton';
import { SearchInput } from '@dimensiondev/ui/SearchInput';
import { Section } from '@dimensiondev/ui/Section';
import { cn } from '@dimensiondev/utils/cn';
import { isRoutePathname } from '@dimensiondev/utils/isRoutePathname';
import { isValidAddressEthereum } from '@dimensiondev/web3/utils/isValidAddress';
import { skipToken, useQuery } from '@tanstack/react-query';
import { type HTMLProps, Suspense, useCallback, useLayoutEffect, useRef, useState } from 'react';

import {
    SEARCH_BAR_FIELD_CLASS_NAME,
    SEARCH_BAR_INPUT_CLASS_NAME,
    SEARCH_BAR_SLOT_CLASS_NAMES,
    SearchBarSkeleton,
    type SearchBarSlot,
} from '#/components/Search/SearchBarSkeleton.js';
import { SearchRecommendation } from '#/components/Search/SearchRecommendation.js';
import { STALE_TIMES } from '#/constants/query.js';
import { usePathname } from '#/esm/navigation.js';
import { resolveExploreSearchType } from '#/helpers/resolveExploreSearchType.js';
import { resolveExploreUrl } from '#/helpers/resolveExploreUrl.js';
import { resolveSearchTypeFromQuery } from '#/helpers/resolveSearchTypeFromQuery.js';
import { resolveSearchUrl } from '#/helpers/resolveSearchUrl.js';
import { resolveSearchUrlType, SearchUrlKind } from '#/helpers/resolveSearchUrlType.js';
import { useComeBack } from '#/hooks/useComeback.js';
import { fireflyWalletProvider } from '#/providers/firefly/Wallet.js';
import { useSearchHistoryStateStore } from '#/store/useSearchHistoryStore.js';
import { type SearchState, useSearchStateStore } from '#/store/useSearchStore.js';

interface SearchBarProps extends HTMLProps<HTMLDivElement> {
    slot: SearchBarSlot;
}

// Both slots are route-gated: the header bar exists only on /search and /explore, the aside bar
// only outside them. The Suspense wrappers below need the same answer to decide whether their
// fallback should reserve height, so the rule lives in one place. `isRoutePathname` compares
// segments, so callers pass the locale-stripped pathname from `#/esm/navigation.js`.
function isSearchBarVisible(slot: SearchBarSlot, pathname: string) {
    const isSearchOrExplore =
        isRoutePathname(pathname, PageRoute.Search) || isRoutePathname(pathname, PageRoute.Explore);
    return slot === 'header' ? isSearchOrExplore : !isSearchOrExplore;
}

const SEARCH_TYPE_TO_EXPLORE: Partial<Record<SearchType, ExploreType>> = {
    [SearchType.Profiles]: ExploreType.TopProfiles,
    [SearchType.Tokens]: ExploreType.CryptoTrends,
    [SearchType.Clubs]: ExploreType.TopChannels,
    [SearchType.Prediction]: ExploreType.Prediction,
};

function resolveExploreUrlFromSearchType(searchType: SearchType): string {
    const exploreType = SEARCH_TYPE_TO_EXPLORE[searchType];
    if (!exploreType) return resolveExploreUrl(ExploreType.Prediction);
    return resolveExploreUrl(exploreType);
}

function useDetectAddress(address?: string) {
    const isAddress = isValidAddressEthereum(address);

    return useQuery({
        queryKey: ['detect-address', address?.toLowerCase()],
        staleTime: STALE_TIMES.HOUR_1,
        enabled: isAddress,
        queryFn: isAddress ? () => fireflyWalletProvider.detectAddress(address) : skipToken,
        select: (data) => data?.list[0],
    });
}

export function SearchBar({ slot, className, ...rest }: SearchBarProps) {
    const [showRecommendation, setShowRecommendation] = useState(false);
    const keepOriginalInputRef = useRef(false);

    const { searchKeyword, searchType, updateState } = useSearchStateStore();
    const { addRecord } = useSearchHistoryStateStore();

    const pathname = usePathname();
    const isSearchPage = isRoutePathname(pathname, PageRoute.Search);
    const rootRef = useRef<HTMLDivElement>(null!);
    const inputRef = useRef<HTMLInputElement>(null);

    const [inputText, setInputText] = useState(searchKeyword);

    const comeback = useComeBack();
    const router = useRouter();

    useOnClickOutside(rootRef, () => {
        setShowRecommendation(false);
    });

    const handleInputSubmit = (state: SearchState) => {
        if (state.q) {
            addRecord(state.q);
            setInputText(state.q);
        }

        // Check if the query is a URL and route accordingly
        const urlResult = resolveSearchUrlType(state.q || '');
        if (urlResult) {
            if (urlResult.kind === SearchUrlKind.FireflyInternal && urlResult.internalPath) {
                router.push(urlResult.internalPath);
                setShowRecommendation(false);
                return;
            }

            // Keep the original URL in the input box for display
            keepOriginalInputRef.current = true;
            if (state.q) setInputText(state.q);

            // Always use the full URL in the search query parameter
            // The search components will detect and extract identifier if needed
            updateState({
                q: state.q,
                type: urlResult.searchType,
                source: urlResult.source,
            });

            setShowRecommendation(false);
            return;
        }

        updateState(state);
        setShowRecommendation(false);
    };

    useLayoutEffect(() => {
        if (!keepOriginalInputRef.current) {
            const currentUrlResult = resolveSearchUrlType(inputText);
            const shouldKeepCurrentInput =
                currentUrlResult?.identifier === searchKeyword && currentUrlResult?.searchType === searchType;

            if (!shouldKeepCurrentInput) {
                setInputText(searchKeyword);
            }
        } else {
            keepOriginalInputRef.current = false;
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [searchKeyword, searchType]);

    const closeRecommendation = useCallback(() => setShowRecommendation(false), []);
    const { data } = useDetectAddress(inputText);
    const isProfile = data?.address_type === 'eoa' || data?.address_type === 'soa';
    const isTokenAddress =
        data?.address_type === 'contract' &&
        !!data.contract_info &&
        (data.contract_type === 'ERC20' || data.contract_type === 'token');

    if (!isSearchBarVisible(slot, pathname)) return null;

    return (
        <div className={cn(SEARCH_BAR_SLOT_CLASS_NAMES[slot], className)} {...rest} ref={rootRef}>
            {isSearchPage && slot === 'header' ? (
                <BackButton className="mr-7 cursor-pointer" onClick={comeback} />
            ) : null}
            <div
                className={cn(
                    SEARCH_BAR_FIELD_CLASS_NAME,
                    'group bg-lightBg text-main focus-within:border-highlight focus-within:bg-primaryBottom',
                )}
                // Christmas skin hook (the right aside's field only); unstyled otherwise.
                data-festive={slot === 'secondary' ? 'aside-search' : undefined}
                data-festive-drift={slot === 'secondary' ? 'c' : undefined}
            >
                <SearchIcon
                    width={18}
                    height={18}
                    className="shrink-0 text-primaryMain group-focus-within:text-highlight"
                />
                <form
                    className="w-full flex-1"
                    onSubmit={(ev) => {
                        ev.preventDefault();

                        const urlResult = resolveSearchUrlType(inputText);
                        const resolvedSearchType =
                            urlResult?.searchType ??
                            (isProfile
                                ? SearchType.Profiles
                                : isTokenAddress
                                  ? SearchType.Tokens
                                  : !isSearchPage
                                    ? resolveSearchTypeFromQuery(
                                          inputText,
                                          isTokenAddress,
                                          resolveExploreSearchType(pathname),
                                      )
                                    : undefined);

                        handleInputSubmit({
                            q: inputText,
                            type: resolvedSearchType,
                        });

                        // handleInputSubmit already handles URL navigation via updateState
                        // Only push for non-URL searches on non-search pages
                        if (!isSearchPage && !urlResult) {
                            const searchUrl = resolveSearchUrl(inputText, resolvedSearchType);
                            router.push(searchUrl);
                        }
                    }}
                >
                    <SearchInput
                        className={cn(SEARCH_BAR_INPUT_CLASS_NAME, 'focus:text-main')}
                        value={inputText}
                        onChange={(ev) => {
                            const newValue = ev.currentTarget.value;
                            setInputText(newValue);

                            if (!newValue && inputText && isSearchPage) {
                                const exploreUrl = resolveExploreUrlFromSearchType(searchType);
                                router.push(exploreUrl);
                            }
                        }}
                        onFocus={() => setShowRecommendation(true)}
                        onClear={() => {
                            setInputText('');
                            if (isSearchPage) {
                                const exploreUrl = resolveExploreUrlFromSearchType(searchType);
                                router.push(exploreUrl);
                            }
                        }}
                    />
                </form>
                {showRecommendation ? (
                    <SearchRecommendation
                        keyword={inputText}
                        onSearch={handleInputSubmit}
                        onSelect={closeRecommendation}
                        onClear={() => inputRef.current?.focus()}
                    />
                ) : null}
            </div>
        </div>
    );
}

// SearchBar reads useSearchParams (through useSearchStateStore), so under cacheComponents it is a
// hole in the static shell and the fallback is what the first paint shows. usePathname is not a
// dynamic API, so resolving the route here — outside the boundary — keeps these wrappers in the
// shell, and lets the fallback reserve height only on the routes where the real bar renders
// something. On the other routes both wrappers bail out before the boundary, so there is no
// fallback to collapse when the streamed chunk arrives.
export function HeaderSearchBar() {
    const pathname = usePathname();

    if (!isSearchBarVisible('header', pathname)) return null;

    return (
        <Suspense fallback={<SearchBarSkeleton slot="header" />}>
            <SearchBar slot="header" />
        </Suspense>
    );
}

export function AsideSearchBar() {
    const pathname = usePathname();

    if (!isSearchBarVisible('secondary', pathname)) return null;

    return (
        <Suspense
            fallback={
                <Section title="Search Bar">
                    <SearchBarSkeleton slot="secondary" />
                </Section>
            }
        >
            <Section title="Search Bar">
                <SearchBar slot="secondary" />
            </Section>
        </Suspense>
    );
}

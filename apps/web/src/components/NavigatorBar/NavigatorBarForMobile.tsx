'use client';

import { useRouter } from '@bprogress/next';
import FireflyIcon from '@dimensiondev/assets/firefly.svg';
import { PageRoute } from '@dimensiondev/enums';
import { MenuIcon } from '@dimensiondev/icons/MenuIcon';
import { SearchIcon } from '@dimensiondev/icons/SearchIcon';
import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { CloseButton } from '@dimensiondev/ui/CloseButton';
import { IconButton } from '@dimensiondev/ui/IconButton';
import { SearchInput } from '@dimensiondev/ui/SearchInput';
import { cn } from '@dimensiondev/utils/cn';
import { isRoutePathname } from '@dimensiondev/utils/isRoutePathname';
import { t } from '@lingui/core/macro';
import { memo, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';

import { HomeTabs } from '#/components/HomeTab/index.js';
import { ProfileAvatar } from '#/components/ProfileAvatar.js';
import { SearchRecommendation } from '#/components/Search/SearchRecommendation.js';
import { IS_FIREFOX } from '#/constants/browser.js';
import { dynamic } from '#/esm/dynamic.js';
import { usePathname } from '#/esm/navigation.js';
import { parseDiscoverPageUrl } from '#/helpers/parseDiscoverPageUrl.js';
import { parseFollowingPageUrl } from '#/helpers/parseFollowingPageUrl.js';
import { resolveExploreSearchType } from '#/helpers/resolveExploreSearchType.js';
import { resolveNavigatorTitle } from '#/helpers/resolveNavigatorTitle.js';
import { resolveSearchTypeFromQuery } from '#/helpers/resolveSearchTypeFromQuery.js';
import { useCurrentProfiles } from '#/hooks/useCurrentProfile.js';
import { useFestiveSkin } from '#/hooks/useFestiveSkin.js';
import { useIsLoginFirefly } from '#/hooks/useIsLoginFirefly.js';
import { useNavigatorState } from '#/store/useNavigatorStore.js';
import { useSearchHistoryStateStore } from '#/store/useSearchHistoryStore.js';
import { type SearchState, useSearchStateStore } from '#/store/useSearchStore.js';

// Loaded only while the Christmas skin is on, so the rest of the year ships none of it.
const FestiveLogoSnow = dynamic(
    () => import('@dimensiondev/ui/festive/FestiveLogoSnow').then((m) => m.FestiveLogoSnow),
    { ssr: false },
);

interface NavigatorBarForMobileProps {
    /** Fix the left button as back button */
    enableFixedBack?: boolean;
    enableSearch?: boolean;
}

const changeBodyOverflow = (overflow: 'auto' | 'hidden') => {
    if (IS_FIREFOX) document.body.style.overflowY = overflow;
};

function getNavigatorTitle() {
    return resolveNavigatorTitle(document.title);
}

export const NavigatorBarForMobile = memo(function NavigatorBarForMobile({
    enableFixedBack = false,
    enableSearch = true,
}: NavigatorBarForMobileProps) {
    const router = useRouter();

    const pathname = usePathname();
    const isSearchPage = isRoutePathname(pathname, PageRoute.Search);
    const isHomePage = !!parseFollowingPageUrl(pathname) || !!parseDiscoverPageUrl(pathname);
    const [searchMode, setSearchMode] = useState(isSearchPage);
    const [showRecommendation, setShowRecommendation] = useState(false);
    const isLogin = useIsLoginFirefly();
    const profiles = useCurrentProfiles();
    const festive = useFestiveSkin();

    const { searchKeyword, updateState } = useSearchStateStore();
    const { updateSidebarOpen } = useNavigatorState();
    const { addRecord } = useSearchHistoryStateStore();

    const inputRef = useRef<HTMLInputElement>(null);
    const [inputText, setInputText] = useState(searchKeyword);
    const [title, setTitle] = useState('');

    const handleInputSubmit = (state: SearchState) => {
        if (state.q) addRecord(state.q);
        updateState(state);
        setShowRecommendation(false);
    };

    useLayoutEffect(() => {
        setInputText(searchKeyword);
    }, [searchKeyword]);

    useEffect(() => {
        const onTouchMove = () => {
            changeBodyOverflow('auto');
        };
        window.addEventListener('touchmove', onTouchMove, { passive: false });

        const onPopState = () => {
            setTimeout(() => {
                const currentTitle = getNavigatorTitle();
                if (currentTitle) setTitle(currentTitle);
            }, 0);
        };
        window.addEventListener('popstate', onPopState);
        return () => {
            onTouchMove();
            window.removeEventListener('popstate', onPopState);
            window.removeEventListener('touchmove', onTouchMove);
        };
    }, []);

    useLayoutEffect(() => {
        const updateTitle = () => {
            const title = getNavigatorTitle();
            if (!title) return;
            setTitle(title);
        };

        updateTitle();
        const animationFrame = requestAnimationFrame(updateTitle);
        const observer = new MutationObserver(updateTitle);

        observer.observe(document.head, {
            childList: true,
            characterData: true,
            subtree: true,
        });
        return () => {
            cancelAnimationFrame(animationFrame);
            observer.disconnect();
        };
    }, [pathname]);

    const closeRecommendation = useCallback(() => setShowRecommendation(false), []);

    return (
        <>
            <header className="flex w-full items-center gap-4 px-4 py-[7px] text-main">
                {searchMode || enableFixedBack || isSearchPage ? (
                    <div className="flex size-10 shrink-0 items-center justify-center">
                        <CloseButton
                            size="lg"
                            shape="circle"
                            className="size-10"
                            onClick={() => {
                                if (isSearchPage || enableFixedBack) router.back();
                                if (!enableSearch) return;
                                setSearchMode(false);
                                setShowRecommendation(false);
                            }}
                        />
                    </div>
                ) : (
                    <div className="flex h-10 shrink-0 items-center justify-start">
                        <ClickableButton
                            className="flex items-center justify-center"
                            aria-label={t`Menu`}
                            touchTarget
                            onClick={() => {
                                updateSidebarOpen(true);
                            }}
                        >
                            {profiles.length ? (
                                profiles.map((x) => (
                                    <div className="relative -mr-2" key={`${x.source}_${x.profileId}`}>
                                        <ProfileAvatar size={30} profile={x} enableSourceIcon={false} />
                                    </div>
                                ))
                            ) : (
                                <MenuIcon width={30} height={30} />
                            )}
                        </ClickableButton>
                    </div>
                )}
                <h1 className="flex h-10 min-w-0 flex-1 items-center justify-center">
                    {searchMode || isSearchPage ? (
                        <form
                            className="flex min-w-0 flex-1 items-center rounded-md bg-lightBg px-3"
                            onSubmit={(ev) => {
                                ev.preventDefault();
                                handleInputSubmit({
                                    q: inputText,
                                    // Resolve the query type on non-search pages (e.g. "$mask" -> tokens);
                                    // keep the current tab on the search page; a plain keyword on an
                                    // Explore tab searches that tab.
                                    type: isSearchPage
                                        ? undefined
                                        : resolveSearchTypeFromQuery(
                                              inputText,
                                              false,
                                              resolveExploreSearchType(pathname),
                                          ),
                                });
                            }}
                        >
                            <SearchIcon width={18} height={18} />
                            <SearchInput
                                value={inputText}
                                onChange={(ev) => setInputText(ev.currentTarget.value)}
                                onFocus={() => {
                                    setShowRecommendation(true);
                                    changeBodyOverflow('hidden');
                                }}
                                onClick={() => changeBodyOverflow('hidden')}
                                onBlur={() => changeBodyOverflow('auto')}
                                onClear={() => setInputText('')}
                            />
                        </form>
                    ) : (
                        <>
                            {isHomePage && isLogin ? (
                                <HomeTabs onlyFilter buttonClass="!mx-auto" containerClass="justify-center h-[54px]" />
                            ) : profiles.length && title ? (
                                <span className="min-w-0 truncate text-[18px] font-bold leading-6">{title}</span>
                            ) : (
                                <span
                                    className={cn('relative inline-flex', {
                                        '-left-2': profiles.length === 3,
                                    })}
                                >
                                    <FireflyIcon />
                                    {/* Christmas skin: snow settled on the wordmark. */}
                                    {festive ? <FestiveLogoSnow placement="wordmark" /> : null}
                                </span>
                            )}
                        </>
                    )}
                </h1>
                {enableSearch && !searchMode ? (
                    <div className="flex size-10 shrink-0 items-center justify-center">
                        <IconButton
                            icon={SearchIcon}
                            label={t`Search`}
                            size="lg"
                            shape="circle"
                            className="size-10"
                            onClick={() => {
                                inputRef.current?.focus();
                                setSearchMode(true);
                            }}
                        />
                    </div>
                ) : null}
            </header>
            {showRecommendation && !isSearchPage ? (
                <SearchRecommendation
                    fullScreen
                    keyword={inputText}
                    onSearch={closeRecommendation}
                    onSelect={closeRecommendation}
                    onClear={() => inputRef.current?.focus()}
                />
            ) : null}
        </>
    );
});

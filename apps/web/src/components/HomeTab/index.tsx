'use client';

import ArrowDownCircleIcon from '@dimensiondev/assets/arrow-circle-down.svg';
import { HomeTab, NetworkType, Source } from '@dimensiondev/enums';
import { useIntersectionObserver } from '@dimensiondev/hooks/useIntersectionObserver';
import { classNames } from '@dimensiondev/utils/classNames';
import { getEnumAsArray } from '@dimensiondev/utils/getEnumAsArray';
import { isRoutePathname } from '@dimensiondev/utils/isRoutePathname';
import { stripLocalePathname } from '@dimensiondev/utils/stripLocalePathname';
import { MenuButton, MenuItem, MenuItems } from '@headlessui/react';
import { Trans } from '@lingui/react/macro';
import { usePathname } from 'next/navigation.js';
import { Suspense, useMemo, useRef } from 'react';

import { ActivitiesFilter } from '#/components/HomeTab/ActivitiesFilter.js';
import { DiscoverFilter } from '#/components/HomeTab/DiscoverFilter.js';
import styles from '#/components/HomeTab/HomeTabs.module.css';
import { IntentPrefetchLink, NoPrefetchLink } from '#/components/HomeTab/IntentPrefetchLink.js';
import { MoreActionMenu } from '#/components/MoreActionMenu.js';
import { SourceTabs } from '#/components/SourceTabs/index.js';
import { ChainFilter } from '#/components/Swap/ChainFilter.js';
import { TradesTypeFilter } from '#/components/Transactions/TradesTypeFilter.js';
import { parseDiscoverPageUrl } from '#/helpers/parseDiscoverPageUrl.js';
import { parseFollowingPageUrl } from '#/helpers/parseFollowingPageUrl.js';
import { resolveHomeUrl } from '#/helpers/resolveHomeUrl.js';
import { resolveSourceUIName } from '#/helpers/resolveSourceName.js';
import { stopPropagation } from '#/helpers/stopEvent.js';
import { TelemetryProvider } from '#/providers/telemetry/index.js';
import { EventId } from '#/providers/types/Telemetry.js';
import { ActivitiesFilterNamespace } from '#/store/useActivitiesFilterStore.js';
import { TradesFilterNamespace } from '#/store/useTradesTypeFilterStore.js';
import { useTransactionsStateStore } from '#/store/useTransactionsStore.js';

const types = {
    [HomeTab.Discover]: [Source.Posts, Source.Prediction, Source.Activities],
    [HomeTab.Following]: [Source.Posts, Source.Transactions, Source.Prediction, Source.Activities],
};
const tabLabels = {
    [HomeTab.Discover]: <Trans>For you</Trans>,
    [HomeTab.Following]: <Trans>Following</Trans>,
};

function resolveHomeTabEventId(tab: HomeTab, source: Source): EventId | null {
    if (tab === HomeTab.Following) {
        switch (source) {
            case Source.Posts:
                return EventId.EVENT_FOLLOWING_POSTS_CLICK;
            case Source.Transactions:
                return EventId.EVENT_FOLLOWING_SWAP_CLICK;
            case Source.Prediction:
                return EventId.EVENT_FOLLOWING_PREDICTIONS_CLICK;
            case Source.Activities:
                return EventId.EVENT_FOLLOWING_ACTIVITIES_CLICK;
            default:
                return null;
        }
    } else {
        switch (source) {
            case Source.Posts:
                return EventId.EVENT_FOR_YOU_POSTS_CLICK;
            case Source.Transactions:
                return EventId.EVENT_FOR_YOU_SWAP_CLICK;
            case Source.Prediction:
                return EventId.EVENT_FOR_YOU_PREDICTIONS_CLICK;
            case Source.Activities:
                return EventId.EVENT_FOR_YOU_ACTIVITIES_CLICK;
            default:
                return null;
        }
    }
}

export function HomeTabs({
    onlyFilter = false,
    buttonClass,
    containerClass,
}: {
    onlyFilter?: boolean;
    buttonClass?: string;
    containerClass?: string;
}) {
    const pathname = stripLocalePathname(usePathname());
    const stablePathnameRef = useRef(
        !isRoutePathname(pathname, '/post/:source/:id/photos/:index', true) ? pathname : '',
    );
    if (!isRoutePathname(pathname, '/post/:source/:id/photos/:index', true)) {
        stablePathnameRef.current = pathname;
    }
    const stablePathname = stablePathnameRef.current;

    const { hasOpenSwap, setHasOpenSwap } = useTransactionsStateStore(NetworkType.Ethereum);
    const { tab: currentTab, source } = useMemo(() => {
        const parsedFollowingPageUrl = parseFollowingPageUrl(stablePathname);
        if (parsedFollowingPageUrl) {
            return {
                source: parsedFollowingPageUrl.source,
                tab: HomeTab.Following,
            } as const;
        }
        const parsedHomePageUrl = parseDiscoverPageUrl(stablePathname);
        if (parsedHomePageUrl) {
            return {
                source: parsedHomePageUrl.source,
                tab: HomeTab.Discover,
            } as const;
        }
        return {
            tab: HomeTab.Discover,
            source: Source.Posts,
        } as const;
    }, [stablePathname]);
    const isFollowingTab = currentTab === HomeTab.Following;

    // A zero-impact sentinel sitting above the sticky bar. Once it leaves the
    // viewport the bar is pinned, which is when the glass fades in — at rest
    // there is nothing behind the bar, so translucency would only look muddy.
    const [sentinelRef, sentinelEntry] = useIntersectionObserver<HTMLDivElement>({ threshold: 0 });
    const isStuck = !!sentinelEntry && !sentinelEntry.isIntersecting;

    return (
        <>
            {!onlyFilter ? (
                // The wrapper marks where the bar sits in flow; the sentinel is
                // offset to the line the bar actually pins at — top-[54px] below
                // md, top-0 from md up. Doing it in CSS keeps the trigger exact at
                // both breakpoints without reading matchMedia during render.
                <div aria-hidden className="pointer-events-none relative -mb-px h-px w-full">
                    <div ref={sentinelRef} className="absolute inset-x-0 top-[-54px] h-px md:top-0" />
                </div>
            ) : null}
            <div
                className={classNames(
                    'sticky top-[54px] z-30 flex w-full flex-col md:top-0',
                    onlyFilter ? 'bg-primaryBottom' : '',
                )}
            >
                {!onlyFilter ? (
                    <div aria-hidden className={classNames(styles.layer, isStuck ? styles.stuck : '')} />
                ) : null}
                <div className={!onlyFilter ? 'max-md:hidden' : ''}>
                    {onlyFilter ? (
                        <div
                            className={classNames(
                                'flex h-[60px] flex-col px-4 max-md:items-center md:pt-2.5',
                                containerClass,
                            )}
                        >
                            <MoreActionMenu
                                loginRequired={false}
                                menuOnClick={stopPropagation}
                                renderMenu={({ close }) => (
                                    <div>
                                        <MenuButton
                                            className={classNames(
                                                'mr-auto inline-flex h-full items-center text-xl font-bold',
                                                buttonClass,
                                            )}
                                            onMouseEnter={(e: React.MouseEvent<HTMLButtonElement>) =>
                                                e.currentTarget.click()
                                            }
                                        >
                                            {tabLabels[currentTab]}
                                            <ArrowDownCircleIcon
                                                width={24}
                                                height={24}
                                                className="ml-2 size-6 shrink-0"
                                            />
                                        </MenuButton>
                                        <MenuItems
                                            onMouseLeave={() => close()}
                                            transition
                                            anchor="bottom start"
                                            className="z-50 w-[128px] origin-top-left !overflow-visible text-xl font-bold outline-none transition data-[closed]:scale-95 data-[closed]:opacity-0"
                                        >
                                            <div className="w-full translate-y-[-50px] pt-[50px]">
                                                <div className="flex w-full flex-col gap-2 overflow-y-auto rounded-[8px] bg-primaryBottom py-3 shadow-messageShadow">
                                                    {getEnumAsArray(HomeTab).map(({ value: tab }) => {
                                                        const type =
                                                            types[tab].includes(source) && tab !== currentTab
                                                                ? source
                                                                : types[tab][0];
                                                        const TabLink =
                                                            tab === HomeTab.Discover
                                                                ? IntentPrefetchLink
                                                                : NoPrefetchLink;
                                                        return (
                                                            <MenuItem key={tab}>
                                                                <TabLink
                                                                    href={resolveHomeUrl(tab, type)}
                                                                    className={classNames(
                                                                        'px-3 py-1 hover:opacity-100',
                                                                        {
                                                                            'opacity-60': currentTab !== tab,
                                                                        },
                                                                    )}
                                                                >
                                                                    {tabLabels[tab]}
                                                                </TabLink>
                                                            </MenuItem>
                                                        );
                                                    })}
                                                </div>
                                            </div>
                                        </MenuItems>
                                    </div>
                                )}
                            />
                        </div>
                    ) : (
                        <SourceTabs
                            className={classNames(
                                '!static !z-auto !bg-transparent transition-colors duration-200',
                                // The divider between the two tab rows is an opaque
                                // near-white; left visible it reads as a hard bar
                                // floating inside the glass. Glass is one continuous
                                // surface, so drop it while the backdrop is active.
                                isStuck ? '!border-transparent' : '',
                            )}
                        >
                            {getEnumAsArray(HomeTab).map(({ value: tab }) => {
                                const isActive = tab === currentTab;
                                const nextSource = types[tab].includes(source) ? source : types[tab][0];
                                const TabLink = tab === HomeTab.Discover ? IntentPrefetchLink : NoPrefetchLink;

                                return (
                                    <TabLink
                                        key={tab}
                                        href={resolveHomeUrl(tab, nextSource)}
                                        aria-current={isActive ? 'page' : undefined}
                                        className={classNames(
                                            'h-[43px] cursor-pointer whitespace-nowrap border-b-4 !px-2 text-center text-base font-bold leading-[43px] active:bg-main/10 md:!h-[45px] md:!px-4 md:!py-2.5 md:leading-6 md:hover:text-highlight',
                                            isActive
                                                ? 'border-highlight text-highlight'
                                                : 'border-transparent text-third',
                                        )}
                                    >
                                        {tabLabels[tab]}
                                    </TabLink>
                                );
                            })}
                        </SourceTabs>
                    )}
                </div>

                {!onlyFilter ? (
                    <div className="mb-2 mt-3 flex h-10 w-full items-center gap-3 px-4">
                        <nav
                            className="no-scrollbar flex min-w-0 flex-1 items-center gap-2 overflow-x-auto"
                            aria-label="Tabs"
                        >
                            {types[currentTab].map((x) => {
                                const isActive = x === source;
                                const TabLink = currentTab === HomeTab.Discover ? IntentPrefetchLink : NoPrefetchLink;

                                return (
                                    <TabLink
                                        key={x}
                                        href={resolveHomeUrl(currentTab, x)}
                                        aria-current={isActive ? 'page' : undefined}
                                        className={classNames(
                                            'flex h-[30px] shrink-0 cursor-pointer items-center justify-center whitespace-nowrap rounded-md px-3 text-xs transition-colors',
                                            isActive
                                                ? 'bg-highlight text-white'
                                                : 'bg-thirdMain text-second hover:text-highlight',
                                        )}
                                        onClick={() => {
                                            const eventId = resolveHomeTabEventId(currentTab, x);
                                            if (eventId) {
                                                TelemetryProvider.captureEvent(eventId, {} as never);
                                            }

                                            if (x === Source.Transactions && !hasOpenSwap) {
                                                setHasOpenSwap(true);
                                            }
                                        }}
                                    >
                                        {x === Source.Swap && !hasOpenSwap ? (
                                            <span className="relative">
                                                {resolveSourceUIName(x)}
                                                <span className="absolute -top-2 right-[-18px] rounded-full bg-danger px-1 py-0.5 text-[9px] leading-[9px] text-white">
                                                    <Trans>New</Trans>
                                                </span>
                                            </span>
                                        ) : (
                                            resolveSourceUIName(x)
                                        )}
                                    </TabLink>
                                );
                            })}
                        </nav>
                        <div className="flex shrink-0 items-center">
                            {source === Source.Posts ? (
                                <Suspense fallback={<div className="size-10" aria-hidden />}>
                                    <DiscoverFilter tab={currentTab} />
                                </Suspense>
                            ) : source === Source.Transactions ? (
                                isFollowingTab ? (
                                    <TradesTypeFilter namespace={TradesFilterNamespace.Following} pageSource="home" />
                                ) : (
                                    <ChainFilter networkType={NetworkType.Ethereum} />
                                )
                            ) : source === Source.Activities ? (
                                <Suspense fallback={<div className="size-10" aria-hidden />}>
                                    <ActivitiesFilter
                                        namespace={ActivitiesFilterNamespace.Home}
                                        hasMatters={!isFollowingTab}
                                    />
                                </Suspense>
                            ) : null}
                        </div>
                    </div>
                ) : null}
            </div>
        </>
    );
}

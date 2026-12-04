'use client';

import { HomeTab, NetworkType, Source } from '@dimensiondev/enums';
import { useIntersectionObserver } from '@dimensiondev/hooks/useIntersectionObserver';
import { CheckIcon } from '@dimensiondev/icons/CheckIcon';
import { ChevronCircleDownIcon } from '@dimensiondev/icons/ChevronCircleDownIcon';
import { Badge } from '@dimensiondev/ui/Badge';
import { FilterChip, FilterChips } from '@dimensiondev/ui/FilterChips';
import { MenuGroup } from '@dimensiondev/ui/MenuGroup';
import { MenuListItem } from '@dimensiondev/ui/MenuListItem';
import { centerTabInStrip, getUnderlineTabClassName } from '@dimensiondev/ui/UnderlineTabs';
import { cn } from '@dimensiondev/utils/cn';
import { getEnumAsArray } from '@dimensiondev/utils/getEnumAsArray';
import { handleTabReselect } from '@dimensiondev/utils/scrollTabListToTop';
import { MenuButton, MenuItem } from '@headlessui/react';
import { Trans, useLingui } from '@lingui/react/macro';
import { type MouseEvent, Suspense, useEffect, useMemo, useRef, useState } from 'react';

import { ActivitiesFilter } from '#/components/HomeTab/ActivitiesFilter.js';
import { DiscoverFilter } from '#/components/HomeTab/DiscoverFilter.js';
import styles from '#/components/HomeTab/HomeTabs.module.css';
import { IntentPrefetchLink, NoPrefetchLink } from '#/components/HomeTab/IntentPrefetchLink.js';
import { MoreActionMenu } from '#/components/MoreActionMenu.js';
import { SourceTabs } from '#/components/SourceTabs/index.js';
import { TradesTypeFilter } from '#/components/Transactions/TradesTypeFilter.js';
import { FEATURE_FLAGS } from '#/constants/featureFlags.js';
import { parseDiscoverPageUrl } from '#/helpers/parseDiscoverPageUrl.js';
import { parseFollowingPageUrl } from '#/helpers/parseFollowingPageUrl.js';
import { resolveHomeUrl } from '#/helpers/resolveHomeUrl.js';
import { resolveSourceUIName } from '#/helpers/resolveSourceName.js';
import { stopPropagation } from '#/helpers/stopEvent.js';
import { usePhotoPreviewAwarePathname } from '#/hooks/usePhotoPreviewAwareLocation.js';
import { TelemetryProvider } from '#/providers/telemetry/index.js';
import { EventId } from '#/providers/types/Telemetry.js';
import { ActivitiesFilterNamespace } from '#/store/useActivitiesFilterStore.js';
import { TradesFilterNamespace } from '#/store/useTradesTypeFilterStore.js';
import { useTransactionsStateStore } from '#/store/useTransactionsStore.js';

// Home source pills omit Activities; /activities deep links still resolve.
const takes = FEATURE_FLAGS.takes ? [Source.Takes] : [];
const types = {
    [HomeTab.Discover]: [Source.Posts, ...takes, Source.Transactions, Source.Prediction],
    [HomeTab.Following]: [Source.Posts, ...takes, Source.Transactions, Source.Prediction],
};
const tabLabels = {
    [HomeTab.Discover]: <Trans>For you</Trans>,
    [HomeTab.Following]: <Trans>Following</Trans>,
};

const PENDING_SOURCE_TIMEOUT_MS = 8000;

/** A modified click opens the link elsewhere and leaves this page as it is. */
function isPlainClick(event: MouseEvent) {
    return event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
}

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
    const { t } = useLingui();
    const stablePathname = usePhotoPreviewAwarePathname();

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

    // The clicked tab or pill is selected at once, so its indicator moves with the click instead of
    // waiting for the route. The choice only counts for the page it was made on, and expires if the
    // navigation never lands.
    const [pending, setPending] = useState<{ tab: HomeTab; source: Source; pathname: string } | null>(null);
    const optimistic = pending && pending.pathname === stablePathname ? pending : null;
    const activeTab = optimistic?.tab ?? currentTab;
    const activeSource = optimistic?.source ?? source;
    useEffect(() => {
        if (!pending) return;
        const timer = setTimeout(() => setPending(null), PENDING_SOURCE_TIMEOUT_MS);
        return () => clearTimeout(timer);
    }, [pending]);

    // A zero-impact sentinel sitting above the sticky bar. Once it leaves the
    // viewport the bar is pinned, which is when the glass fades in — at rest
    // there is nothing behind the bar, so translucency would only look muddy.
    const [sentinelRef, sentinelEntry] = useIntersectionObserver<HTMLDivElement>({ threshold: 0 });
    const isStuck = !!sentinelEntry && !sentinelEntry.isIntersecting;

    // Keep the active pill in view when the row overflows (narrow phones, long locales).
    const pillsRef = useRef<HTMLDivElement>(null);
    useEffect(() => {
        const container = pillsRef.current;
        const pill = container?.querySelector<HTMLElement>('[aria-current="page"]');
        if (!container || !pill) return;
        centerTabInStrip(pill, container);
        let cancelled = false;
        void document.fonts?.ready.then(() => {
            if (!cancelled) centerTabInStrip(pill, container);
        });
        return () => {
            cancelled = true;
        };
    }, [currentTab, activeSource]);

    return (
        <>
            {!onlyFilter ? (
                // The wrapper marks where the bar sits in flow; the sentinel is
                // offset to the line the bar actually pins at — under the mobile header below
                // md, top-0 from md up. Doing it in CSS keeps the trigger exact at
                // both breakpoints without reading matchMedia during render.
                <div aria-hidden className="pointer-events-none relative -mb-px h-px w-full">
                    <div
                        ref={sentinelRef}
                        className="absolute inset-x-0 top-[calc(var(--mobile-header-offset,54px)*-1)] h-px md:top-0"
                    />
                </div>
            ) : null}
            <div
                className={cn(
                    'sticky top-[var(--mobile-header-offset,54px)] z-30 flex w-full flex-col transition-[top] duration-200 motion-reduce:transition-none md:top-0',
                    // onlyFilter is the switcher inside the mobile header; it lets the header's glass show.
                    onlyFilter ? 'bg-primaryBottom max-md:bg-transparent' : '',
                )}
            >
                {!onlyFilter ? <div aria-hidden className={cn(styles.layer, isStuck ? styles.stuck : '')} /> : null}
                <div className={!onlyFilter ? 'max-md:hidden' : ''}>
                    {onlyFilter ? (
                        <div
                            className={cn('flex h-[60px] flex-col px-4 max-md:items-center md:pt-2.5', containerClass)}
                        >
                            <MoreActionMenu
                                loginRequired={false}
                                menuOnClick={stopPropagation}
                                menuButton={
                                    <MenuButton
                                        className={cn(
                                            'mr-auto inline-flex h-full items-center text-xl font-bold',
                                            buttonClass,
                                        )}
                                    >
                                        {tabLabels[currentTab]}
                                        <ChevronCircleDownIcon
                                            width={24}
                                            height={24}
                                            className="ml-2 size-6 shrink-0"
                                        />
                                    </MenuButton>
                                }
                            >
                                <MenuGroup anchor="bottom start" dense onClick={stopPropagation}>
                                    {getEnumAsArray(HomeTab).map(({ value: tab }) => {
                                        const type =
                                            types[tab].includes(source) && tab !== currentTab ? source : types[tab][0];
                                        const TabLink = tab === HomeTab.Discover ? IntentPrefetchLink : NoPrefetchLink;
                                        return (
                                            <MenuItem key={tab}>
                                                <TabLink
                                                    href={resolveHomeUrl(tab, type)}
                                                    className="block min-w-[160px] data-[focus]:bg-bg"
                                                >
                                                    <MenuListItem
                                                        title={tabLabels[tab]}
                                                        trailing={
                                                            tab === currentTab ? (
                                                                <CheckIcon className="size-4 shrink-0 text-highlight" />
                                                            ) : null
                                                        }
                                                    />
                                                </TabLink>
                                            </MenuItem>
                                        );
                                    })}
                                </MenuGroup>
                            </MoreActionMenu>
                        </div>
                    ) : (
                        <SourceTabs
                            className={cn(
                                '!static z-auto bg-transparent transition-colors duration-200',
                                // The divider between the two tab rows is an opaque
                                // near-white; left visible it reads as a hard bar
                                // floating inside the glass. Glass is one continuous
                                // surface, so drop it while the backdrop is active.
                                isStuck ? 'border-transparent' : '',
                            )}
                        >
                            {getEnumAsArray(HomeTab).map(({ value: tab }) => {
                                const isActive = tab === activeTab;
                                const nextSource = types[tab].includes(source) ? source : types[tab][0];
                                const TabLink = tab === HomeTab.Discover ? IntentPrefetchLink : NoPrefetchLink;

                                return (
                                    <TabLink
                                        key={tab}
                                        href={resolveHomeUrl(tab, nextSource)}
                                        aria-current={isActive ? 'page' : undefined}
                                        className={cn(
                                            getUnderlineTabClassName({ active: isActive }),
                                            '!px-2 text-base md:!h-[45px] md:!px-4 md:!py-2.5',
                                        )}
                                        onClick={(event) => {
                                            if (isActive) handleTabReselect(event);
                                            else if (isPlainClick(event)) {
                                                setPending({ tab, source: nextSource, pathname: stablePathname });
                                            }
                                        }}
                                    >
                                        {tabLabels[tab]}
                                    </TabLink>
                                );
                            })}
                        </SourceTabs>
                    )}
                </div>

                {!onlyFilter ? (
                    <div className="my-2 flex h-11 w-full items-center gap-3 px-4">
                        <FilterChips
                            ref={pillsRef}
                            // pr-6 + the right-edge fade: a clipped pill reads as "more to scroll",
                            // and at the end of the row the fade only covers the padding.
                            className="no-scrollbar min-w-0 flex-1 items-center self-stretch overflow-x-auto pr-6 [mask-image:linear-gradient(to_right,black_calc(100%-24px),transparent)]"
                            role="navigation"
                            aria-label={t`Tabs`}
                        >
                            {types[currentTab].map((x) => {
                                const isActive = x === activeSource;
                                const TabLink = currentTab === HomeTab.Discover ? IntentPrefetchLink : NoPrefetchLink;

                                return (
                                    <FilterChip
                                        key={x}
                                        component={TabLink}
                                        href={resolveHomeUrl(currentTab, x)}
                                        selected={isActive}
                                        touchTarget
                                        className="shrink-0 justify-center whitespace-nowrap"
                                        onClick={(event) => {
                                            if (isActive) {
                                                handleTabReselect(event);
                                                return;
                                            }
                                            if (isPlainClick(event)) {
                                                setPending({ tab: currentTab, source: x, pathname: stablePathname });
                                            }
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
                                                <Badge
                                                    tone="danger"
                                                    variant="solid"
                                                    size="new"
                                                    className="absolute -top-2 right-[-18px]"
                                                >
                                                    <Trans>New</Trans>
                                                </Badge>
                                            </span>
                                        ) : (
                                            resolveSourceUIName(x)
                                        )}
                                    </FilterChip>
                                );
                            })}
                        </FilterChips>
                        <div className="flex shrink-0 items-center">
                            {source === Source.Posts ? (
                                <Suspense fallback={<div className="size-10" aria-hidden />}>
                                    <DiscoverFilter tab={currentTab} />
                                </Suspense>
                            ) : source === Source.Transactions ? (
                                isFollowingTab ? (
                                    <TradesTypeFilter namespace={TradesFilterNamespace.Following} pageSource="home" />
                                ) : (
                                    // The discover endpoints cannot filter by chain yet (FW-8418).
                                    <TradesTypeFilter
                                        namespace={TradesFilterNamespace.Discover}
                                        pageSource="home"
                                        hideChainFilter
                                    />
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

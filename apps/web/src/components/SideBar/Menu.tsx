'use client';

import CircleShareIcon from '@dimensiondev/assets/circle-share.svg';
import PerpetualsSelectedIcon from '@dimensiondev/assets/perpetuals.selected.svg';
import PerpetualsIcon from '@dimensiondev/assets/perpetuals.svg';
import SettingsSelectedIcon from '@dimensiondev/assets/setting.selected.svg';
import SettingsIcon from '@dimensiondev/assets/setting.svg';
import { PageRoute, STATUS } from '@dimensiondev/enums';
import { envs } from '@dimensiondev/envs/web';
import { useIsLarge } from '@dimensiondev/hooks/useMediaQuery';
import { useMounted } from '@dimensiondev/hooks/useMounted';
import { BaseMenuItem } from '@dimensiondev/ui/BaseMenuItem';
import { classNames } from '@dimensiondev/utils/classNames';
import { isRoutePathname } from '@dimensiondev/utils/isRoutePathname';
import { Trans } from '@lingui/react/macro';
import { compact } from 'lodash-es';
import { usePathname } from 'next/navigation.js';
import { memo } from 'react';

import { Link } from '#/components/Link.js';
import { OpenFireflyAppButton } from '#/components/OpenFireflyAppButton.js';
import { DEFAULT_PERPS_MARKET, toPerpsMarketPath } from '#/components/Perps/marketSelection.js';
import { BookmarkMenu } from '#/components/SideBar/BookmarkMenu.js';
import { ChatMenu } from '#/components/SideBar/ChatMenu.js';
import { ExclusiveEvents } from '#/components/SideBar/ExclusiveEvents.js';
import { ExploreEntranceMenu } from '#/components/SideBar/ExploreEntranceMenu.js';
import { HomeEntry } from '#/components/SideBar/HomeEntry.js';
import { MessagesMenu } from '#/components/SideBar/MessagesMenu.js';
import { NotificationMenu } from '#/components/SideBar/NotificationMenu.js';
import { Post } from '#/components/SideBar/Post.js';
import { PredictionMenu } from '#/components/SideBar/PredictionMenu.js';
import { Profile } from '#/components/SideBar/Profile.js';
import { FEATURE_FLAGS } from '#/constants/featureFlags.js';
import { dynamic } from '#/esm/dynamic.js';
import { useIsLogin } from '#/hooks/useIsLogin.js';
import { useIsLoginFirefly } from '#/hooks/useIsLoginFirefly.js';
import { useSignedInSlotState } from '#/hooks/useSignedInSlotState.js';
import { capturePerpsEvent } from '#/providers/telemetry/capturePerpsEvent.js';
import { EventId } from '#/providers/types/Telemetry.js';
import { useNavigatorState } from '#/store/useNavigatorStore.js';

const Footer = dynamic(() => import('#/components/SideBar/Footer.js').then((x) => x.Footer), {
    ssr: false,
});

interface MenuProps {
    collapsed?: boolean;
}

export const Menu = memo(function Menu({ collapsed = false }: MenuProps) {
    const pathname = usePathname();
    const isDesktop = useIsLarge();
    const mounted = useMounted();
    const isLogin = useIsLogin();
    const isLoginFirefly = useIsLoginFirefly();
    const { updateSidebarOpen } = useNavigatorState();

    const sessionState = useSignedInSlotState(isLogin || isLoginFirefly);

    const settingsHref = mounted && isDesktop ? '/settings/general' : PageRoute.Settings;
    // Keep the account entries in the list while the session is still unknown so the shell never
    // grows a row after hydration. Their `data-session-only` marks them as reserved space, which
    // globals.css hides for visitors whose session hint cookie says there is nothing to reserve.
    const showAccountMenus = sessionState !== 'signed-out';
    const reservesAccountMenus = sessionState === 'pending';

    return (
        <nav className="relative flex min-h-[658px] flex-1 flex-col">
            <menu role="list" className="flex flex-1 flex-col gap-y-7">
                <li className="flex overflow-hidden">
                    <menu role="list" className="w-full overflow-hidden">
                        <HomeEntry collapsed={collapsed} />
                        {compact([
                            {
                                href: PageRoute.Explore,
                                name: <Trans>Explore</Trans>,
                                match: () => pathname.startsWith(PageRoute.Explore),
                            },
                            FEATURE_FLAGS.perpetuals
                                ? {
                                      href: toPerpsMarketPath(DEFAULT_PERPS_MARKET),
                                      name: <Trans>Perpetuals</Trans>,
                                      icon: PerpetualsIcon,
                                      selectedIcon: PerpetualsSelectedIcon,
                                      match: () => pathname.startsWith(PageRoute.Perpetuals),
                                  }
                                : null,
                            {
                                href: PageRoute.PredictionCategory,
                                name: <Trans>Predictions</Trans>,
                                match: () => pathname.startsWith(PageRoute.PredictionCategory),
                            },
                            FEATURE_FLAGS.messages
                                ? {
                                      href: PageRoute.Messages,
                                      name: <Trans>Messages</Trans>,
                                      match: () => isRoutePathname(pathname, PageRoute.Messages),
                                  }
                                : null,
                            showAccountMenus
                                ? {
                                      href: PageRoute.Notifications,
                                      name: <Trans>Notifications</Trans>,
                                      match: () => pathname.startsWith(PageRoute.Notifications),
                                      signedInOnly: true,
                                  }
                                : null,
                            showAccountMenus
                                ? {
                                      href: PageRoute.Bookmarks,
                                      name: <Trans>Bookmarks</Trans>,
                                      match: () => isRoutePathname(pathname, PageRoute.Bookmarks),
                                      signedInOnly: true,
                                  }
                                : null,
                            showAccountMenus && envs.external.NEXT_PUBLIC_CHAT === STATUS.Enabled
                                ? {
                                      href: PageRoute.Chat,
                                      name: <Trans>Chat</Trans>,
                                      match: () => isRoutePathname(pathname, PageRoute.Chat),
                                      signedInOnly: true,
                                  }
                                : null,
                            showAccountMenus
                                ? {
                                      href: '/profile',
                                      name: <Trans>Profile</Trans>,
                                      signedInOnly: true,
                                  }
                                : null,
                            {
                                href: PageRoute.Events,
                                name: <Trans>Exclusive Events</Trans>,
                                match: () => isRoutePathname(pathname, PageRoute.Events),
                            },
                            {
                                href: settingsHref,
                                name: <Trans>Settings</Trans>,
                                icon: SettingsIcon,
                                selectedIcon: SettingsSelectedIcon,
                                match: () => isRoutePathname(pathname, PageRoute.Settings),
                            },
                        ]).map((item) => {
                            const isSelected = Boolean(item.match?.());
                            const NormalIcon = item.icon;
                            const SelectedIcon = item.selectedIcon;
                            const FallbackIcon = isSelected
                                ? (SelectedIcon ?? NormalIcon)
                                : (NormalIcon ?? SelectedIcon);
                            const isPerpetuals = item.href.startsWith(`${PageRoute.Perpetuals}/`);
                            const iconSize = isPerpetuals ? {} : { width: 20, height: 20 };
                            // A stale `firefly_session_hint=1` cookie keeps these rows painted for a
                            // visitor who turns out to be signed out, so the reserved space must stay
                            // inert until the session resolves — otherwise the links are live.
                            const isReserved = Boolean(reservesAccountMenus && item.signedInOnly);

                            return (
                                <li
                                    className={classNames('flex w-full rounded-lg text-main outline-none', {
                                        'pointer-events-none': isReserved,
                                    })}
                                    key={item.href}
                                    aria-disabled={isReserved || undefined}
                                    data-session-only={isReserved ? '' : undefined}
                                    onClick={() => {
                                        if (isPerpetuals) capturePerpsEvent(EventId.PERPS_CLICK, {});
                                        updateSidebarOpen(false);
                                    }}
                                >
                                    {{
                                        [PageRoute.Events]: (
                                            <ExclusiveEvents isSelected={isSelected} collapsed={collapsed} />
                                        ),
                                        [PageRoute.Profile]: <Profile collapsed={collapsed} />,
                                        [PageRoute.Notifications]: (
                                            <NotificationMenu isSelected={isSelected} collapsed={collapsed} />
                                        ),
                                        [PageRoute.Messages]: (
                                            <MessagesMenu isSelected={isSelected} collapsed={collapsed} />
                                        ),
                                        [PageRoute.Chat]: <ChatMenu isSelected={isSelected} collapsed={collapsed} />,
                                        [PageRoute.Bookmarks]: (
                                            <BookmarkMenu isSelected={isSelected} collapsed={collapsed} />
                                        ),
                                        [PageRoute.Explore]: (
                                            <ExploreEntranceMenu isSelected={isSelected} collapsed={collapsed} />
                                        ),
                                        [PageRoute.PredictionCategory]: (
                                            <PredictionMenu isSelected={isSelected} collapsed={collapsed} />
                                        ),
                                    }[item.href] ?? (
                                        <BaseMenuItem
                                            href={item.href}
                                            isSelected={isSelected}
                                            collapsed={collapsed}
                                            menuName={item.name}
                                            icon={
                                                NormalIcon && SelectedIcon ? (
                                                    <span className="relative flex size-5 items-center justify-center">
                                                        <NormalIcon
                                                            {...iconSize}
                                                            className={
                                                                isSelected ? 'hidden' : 'block group-hover:hidden'
                                                            }
                                                        />
                                                        <SelectedIcon
                                                            {...iconSize}
                                                            className={
                                                                isSelected ? 'block' : 'hidden group-hover:block'
                                                            }
                                                        />
                                                    </span>
                                                ) : FallbackIcon ? (
                                                    <FallbackIcon {...iconSize} />
                                                ) : (
                                                    <></>
                                                )
                                            }
                                            LinkComponent={Link}
                                        />
                                    )}
                                </li>
                            );
                        })}

                        <li className="md:hidden">
                            <OpenFireflyAppButton className="flex w-full items-center gap-x-3 p-2 text-fireflyBrand">
                                <CircleShareIcon width={20} height={20} />
                                <span className="text-lg font-bold leading-6">
                                    <Trans>Mobile App</Trans>
                                </span>
                            </OpenFireflyAppButton>
                        </li>
                        <Post collapsed={collapsed} />
                    </menu>
                </li>
            </menu>
            <Footer collapsed={collapsed} />
        </nav>
    );
});

'use client';

import { DEFAULT_SOCIAL_SOURCE } from '@dimensiondev/constants/computed';
import { NotificationTab, PageRoute } from '@dimensiondev/enums';
import { useScrollDirection } from '@dimensiondev/hooks/useScrollDirection';
import { ExploreIcon } from '@dimensiondev/icons/ExploreIcon';
import { HomeIcon } from '@dimensiondev/icons/HomeIcon';
import { NotificationIcon } from '@dimensiondev/icons/NotificationIcon';
import { TradeIcon } from '@dimensiondev/icons/TradeIcon';
import { UserIcon } from '@dimensiondev/icons/UserIcon';
import { WalletIcon } from '@dimensiondev/icons/WalletIcon';
import { MobileTabBar, type MobileTabBarItem } from '@dimensiondev/ui/MobileTabBar';
import { stripLocalePathname } from '@dimensiondev/utils/stripLocalePathname';
import { t } from '@lingui/core/macro';
import { compact } from 'lodash-es';
import { usePathname } from 'next/navigation.js';
import { memo, useEffect } from 'react';

import { Link } from '#/components/Link.js';
import { isHomePathname } from '#/components/SideBar/HomeEntry.js';
import { openLoginModalWithGuard } from '#/controllers/openLoginModal.js';
import { resolveDiscoverUrl } from '#/helpers/resolveDiscoverUrl.js';
import { resolveFollowingUrl } from '#/helpers/resolveFollowingUrl.js';
import { resolveNotificationSourceTab } from '#/helpers/resolveNotificationTab.js';
import { resolveNotificationUrl } from '#/helpers/resolveNotificationUrl.js';
import { useExploreEntryHref } from '#/hooks/useExploreEntryHref.js';
import { useIsCreatedPrivyWallet } from '#/hooks/useIsCreatedPrivyWallet.js';
import { useIsLogin, useIsLoginDiscoverSource } from '#/hooks/useIsLogin.js';
import { useIsLoginFirefly } from '#/hooks/useIsLoginFirefly.js';
import { useNewestNotification } from '#/hooks/useNewestNotification.js';
import { useOpenContextualFireflyWallet } from '#/hooks/useOpenContextualFireflyWallet.js';
import { usePredictionsEntryHref } from '#/hooks/usePredictionsEntryHref.js';

const TRADE_PATH_PREFIXES = ['/predictions', '/polymarket', '/opinion', PageRoute.Perpetuals];

function resolveActiveKey(pathname: string) {
    if (isHomePathname(pathname)) return 'home';
    if (TRADE_PATH_PREFIXES.some((prefix) => pathname.startsWith(prefix))) return 'trade';
    if (pathname.startsWith(PageRoute.Explore) || pathname.startsWith(PageRoute.Search)) return 'explore';
    if (pathname.startsWith(PageRoute.Notifications)) return 'notifications';
    return undefined;
}

/**
 * The mobile bottom navigation (#11852), mounted by the tab-level route groups. It renders a
 * spacer of its own height so the last item of the page is never under the bar, and while the
 * page scrolls down it turns translucent and collapses the header.
 */
export const AppMobileTabBar = memo(function AppMobileTabBar() {
    const pathname = stripLocalePathname(usePathname());
    const isLogin = useIsLogin();
    const isLoginFirefly = useIsLoginFirefly();
    const isLoginDiscoverSource = useIsLoginDiscoverSource();
    const { isCreatedPrivyWallet } = useIsCreatedPrivyWallet();
    const openWallet = useOpenContextualFireflyWallet();
    const newestNotification = useNewestNotification();
    const predictionsHref = usePredictionsEntryHref();
    const exploreHref = useExploreEntryHref();
    const scrollDirection = useScrollDirection();

    const isScrollingDown = scrollDirection === 'down';

    // The same scroll signal collapses the mobile header; see `--mobile-header-offset` in globals.css.
    useEffect(() => {
        const root = document.documentElement;
        root.toggleAttribute('data-mobile-header-collapsed', isScrollingDown);
        return () => root.removeAttribute('data-mobile-header-collapsed');
    }, [isScrollingDown]);

    const isSignedIn = isLogin || isLoginFirefly;
    const activeKey = resolveActiveKey(pathname);

    const home: MobileTabBarItem = {
        key: 'home',
        label: t`Home`,
        icon: HomeIcon,
        href: isLoginDiscoverSource
            ? resolveFollowingUrl(DEFAULT_SOCIAL_SOURCE)
            : resolveDiscoverUrl(DEFAULT_SOCIAL_SOURCE),
    };
    const trade: MobileTabBarItem = { key: 'trade', label: t`Trade`, icon: TradeIcon, href: predictionsHref };
    const explore: MobileTabBarItem = { key: 'explore', label: t`Explore`, icon: ExploreIcon, href: exploreHref };

    const items: MobileTabBarItem[] = isSignedIn
        ? compact([
              home,
              trade,
              // The wallet panel only exists once the Firefly session has a Privy wallet.
              isLoginFirefly && isCreatedPrivyWallet
                  ? { key: 'wallet', label: t`Wallet`, icon: WalletIcon, onClick: () => void openWallet() }
                  : null,
              explore,
              {
                  key: 'notifications',
                  label: t`Notifications`,
                  icon: NotificationIcon,
                  href: resolveNotificationUrl(
                      newestNotification?.type
                          ? resolveNotificationSourceTab(newestNotification.type)
                          : NotificationTab.All,
                  ),
                  badge: !!newestNotification && activeKey !== 'notifications',
              },
          ])
        : [
              home,
              trade,
              explore,
              {
                  key: 'sign-in',
                  label: t`Sign in`,
                  icon: UserIcon,
                  onClick: () => openLoginModalWithGuard(),
                  prominent: true,
              },
          ];

    return (
        <>
            <div aria-hidden className="h-[calc(3.5rem+env(safe-area-inset-bottom))] shrink-0 md:hidden" />
            <MobileTabBar
                items={items}
                activeKey={activeKey}
                LinkComponent={Link}
                translucent={isScrollingDown}
                label={t`Primary`}
                className="z-30 md:hidden"
            />
        </>
    );
});

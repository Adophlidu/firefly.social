'use client';

import { DEFAULT_SOCIAL_SOURCE } from '@dimensiondev/constants/computed';
import { PageRoute, SourceInURL } from '@dimensiondev/enums';
import { HomeIcon } from '@dimensiondev/icons/HomeIcon';
import { BaseMenuItem } from '@dimensiondev/ui/BaseMenuItem';
import { stripLocalePathname } from '@dimensiondev/utils/stripLocalePathname';
import { Trans } from '@lingui/react/macro';
import { usePathname } from 'next/navigation.js';

import { Link } from '#/components/Link.js';
import { MenuIcon } from '#/components/SideBar/MenuIcon.js';
import { parseFollowingPageUrl } from '#/helpers/parseFollowingPageUrl.js';
import { resolveDiscoverUrl } from '#/helpers/resolveDiscoverUrl.js';
import { resolveFollowingUrl } from '#/helpers/resolveFollowingUrl.js';
import { useIsLoginDiscoverSource } from '#/hooks/useIsLogin.js';
import { useNavigatorState } from '#/store/useNavigatorStore.js';

interface HomeEntryProps {
    collapsed: boolean;
}

function isDiscoverPath(pathname: string) {
    return [SourceInURL.Posts, SourceInURL.Prediction, SourceInURL.Predictions, SourceInURL.Activities].some(
        (p) => pathname === `/${p}`,
    );
}

/** Whether a locale-stripped pathname is one of the home feeds. */
export function isHomePathname(pathname: string) {
    return pathname === PageRoute.Home || isDiscoverPath(pathname) || !!parseFollowingPageUrl(pathname);
}

export function HomeEntry({ collapsed }: HomeEntryProps) {
    const pathname = stripLocalePathname(usePathname());
    const isLogin = useIsLoginDiscoverSource();
    const { updateSidebarOpen } = useNavigatorState();

    const homeUrl = isLogin ? resolveFollowingUrl(DEFAULT_SOCIAL_SOURCE) : resolveDiscoverUrl(DEFAULT_SOCIAL_SOURCE);

    const isSelected = isHomePathname(pathname);

    return (
        <li
            className="flex w-full rounded-lg text-main outline-none"
            onClick={() => {
                updateSidebarOpen(false);
            }}
        >
            <BaseMenuItem
                href={homeUrl}
                isSelected={isSelected}
                collapsed={collapsed}
                menuName={<Trans>Home</Trans>}
                icon={<MenuIcon name="home" SelectedIcon={HomeIcon} isSelected={isSelected} />}
                LinkComponent={Link}
            />
        </li>
    );
}

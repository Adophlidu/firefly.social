'use client';

import HomeSelectedIcon from '@dimensiondev/assets/home.selected.svg';
import HomeIcon from '@dimensiondev/assets/home.svg';
import { DEFAULT_SOCIAL_SOURCE } from '@dimensiondev/constants/computed';
import { PageRoute, SourceInURL } from '@dimensiondev/enums';
import { BaseMenuItem } from '@dimensiondev/ui/BaseMenuItem';
import { stripLocalePathname } from '@dimensiondev/utils/stripLocalePathname';
import { Trans } from '@lingui/react/macro';
import { usePathname } from 'next/navigation.js';

import { Link } from '#/components/Link.js';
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

export function HomeEntry({ collapsed }: HomeEntryProps) {
    const pathname = stripLocalePathname(usePathname());
    const isLogin = useIsLoginDiscoverSource();
    const { updateSidebarOpen } = useNavigatorState();

    const homeUrl = isLogin ? resolveFollowingUrl(DEFAULT_SOCIAL_SOURCE) : resolveDiscoverUrl(DEFAULT_SOCIAL_SOURCE);

    const isSelected = pathname === PageRoute.Home || isDiscoverPath(pathname) || !!parseFollowingPageUrl(pathname);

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
                icon={
                    <span className="relative flex size-5 items-center justify-center">
                        <HomeIcon
                            width={20}
                            height={20}
                            className={isSelected ? 'hidden' : 'block group-hover:hidden'}
                        />
                        <HomeSelectedIcon
                            width={20}
                            height={20}
                            className={isSelected ? 'block' : 'hidden group-hover:block'}
                        />
                    </span>
                }
                LinkComponent={Link}
            />
        </li>
    );
}

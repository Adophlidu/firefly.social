'use client';

import { SORTED_SOCIAL_SOURCES } from '@dimensiondev/constants/computed';
import { PageRoute } from '@dimensiondev/enums';
import { UserIcon } from '@dimensiondev/icons/UserIcon';
import { BaseMenuItem, type BaseMenuItemLinkProps } from '@dimensiondev/ui/BaseMenuItem';
import { matchPath } from '@dimensiondev/utils/matchPath';
import { Trans } from '@lingui/react/macro';
import { useMemo } from 'react';

import { Link } from '#/components/Link.js';
import { MenuIcon } from '#/components/SideBar/MenuIcon.js';
import { usePathname } from '#/esm/navigation.js';
import { getFireflyProfileUrl } from '#/helpers/getFireflyProfileUrl.js';
import { getProfileUrl } from '#/helpers/getProfileUrl.js';
import { isSameFireflyIdentity } from '#/helpers/isSameFireflyIdentity.js';
import { parseProfileUrl } from '#/helpers/parseProfileUrl.js';
import { useAllConnectionsFormattedWithProfiles } from '#/hooks/useAllConnectionsFormattedWithProfiles.js';
import { useCurrentFireflyAccountUID } from '#/hooks/useCurrentFireflyAccountUID.js';
import { useCurrentFireflyProfilesAll } from '#/hooks/useCurrentFireflyProfiles.js';
import { useCurrentProfileFirstAvailable } from '#/hooks/useCurrentProfile.js';

interface ProfileProps {
    collapsed?: boolean;
}

// The profile route is a dynamic segment (unbounded handles, no static params), and the client
// router never reuses dynamic page segments on navigation: each click refetched the RSC payload
// and showed profile/loading.tsx. Like ExploreEntranceMenu, prefetch the full route so the
// cached payload renders instantly while react-query refreshes the profile and feed behind it.
function ProfileLink(props: BaseMenuItemLinkProps) {
    return <Link {...props} prefetch />;
}

export function Profile({ collapsed: sideBarCollapsed = false }: ProfileProps) {
    const profile = useCurrentProfileFirstAvailable();
    const profiles = useCurrentFireflyProfilesAll();
    const { data: connections } = useAllConnectionsFormattedWithProfiles();

    // Land on the primary account (per-source connection.isDefault) rather
    // than the active session profile. PrimaryButton refetches the
    // ['allConnections'] query this reads, so it stays in sync.
    const primaryProfile = useMemo(() => {
        const groups = connections?.socialConnections;
        if (!groups) return null;

        for (const source of SORTED_SOCIAL_SOURCES) {
            const group = groups.find((x) => x.source === source);
            if (!group) continue;
            const primary = group.items.find(({ connection, profile }) => {
                const isConnected =
                    ('connectedAt' in connection && connection.connectedAt) ||
                    ('connected' in connection && connection.connected);
                return isConnected && connection.isDefault && profile;
            });
            if (primary) return primary.profile;
        }

        return null;
    }, [connections]);

    const pathname = usePathname();
    const currentUid = useCurrentFireflyAccountUID();
    // An account with a Firefly profile lands on it; otherwise fall back to the primary social profile.
    const href = currentUid
        ? getFireflyProfileUrl(currentUid)
        : primaryProfile
          ? getProfileUrl(primaryProfile)
          : profile
            ? getProfileUrl(profile)
            : PageRoute.Profile;
    const isSelected = useMemo(() => {
        // The Firefly account page (/profile/firefly/:uid[/:tab]) is keyed by uid, which is not
        // in the social/wallet profile list below.
        const [, root, segment, uid] = pathname.split('/');
        if (root === 'profile' && segment === 'firefly') return !!currentUid && uid === currentUid;
        if (profiles.length) {
            const parsedProfileUrl = parseProfileUrl(pathname);
            return parsedProfileUrl
                ? profiles
                      .filter((x) => x.identity.source === parsedProfileUrl.source)
                      .some((x) => {
                          return isSameFireflyIdentity(
                              { source: x.identity.source, id: x.handle },
                              { source: parsedProfileUrl.source, id: parsedProfileUrl.id },
                          );
                      })
                : false;
        }
        return pathname === PageRoute.Profile || !!matchPath(`/profile/:source`, pathname, false);
    }, [pathname, profiles, currentUid]);

    return (
        <BaseMenuItem
            href={href}
            isSelected={isSelected}
            collapsed={sideBarCollapsed}
            menuName={<Trans>Profile</Trans>}
            icon={<MenuIcon name="profile" SelectedIcon={UserIcon} isSelected={isSelected} />}
            LinkComponent={ProfileLink}
        />
    );
}

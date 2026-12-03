'use client';

import { FollowCategory } from '@dimensiondev/enums';
import { UnderlineTab, UnderlineTabs } from '@dimensiondev/ui/UnderlineTabs';
import { Trans } from '@lingui/react/macro';
import { compact } from 'lodash-es';
import { useSelectedLayoutSegment } from 'next/navigation.js';
import { type PropsWithChildren, useMemo } from 'react';

import { Link } from '#/components/Link.js';
import { getProfileUrl } from '#/helpers/getProfileUrl.js';
import { isSameProfile } from '#/helpers/isSameProfile.js';
import { narrowToSocialSource } from '#/helpers/narrowToSocialSource.js';
import { useCurrentProfile } from '#/hooks/useCurrentProfile.js';
import type { Profile } from '#/providers/types/SocialMedia.js';

export function FollowPageLayout({
    children,
    category,
    profile,
}: PropsWithChildren<{ category?: FollowCategory; profile: Profile }>) {
    const segmentCategory = useSelectedLayoutSegment() as FollowCategory | null;
    const activeCategory = category ?? segmentCategory;
    const source = narrowToSocialSource(profile.source);
    const myProfile = useCurrentProfile(source);

    const tabs = useMemo(
        () =>
            compact([
                !isSameProfile(myProfile, profile)
                    ? {
                          title: <Trans>Followers you know</Trans>,
                          value: FollowCategory.Mutuals,
                          link: getProfileUrl(profile, FollowCategory.Mutuals),
                      }
                    : null,
                {
                    title: <Trans>Following</Trans>,
                    value: FollowCategory.Following,
                    link: getProfileUrl(profile, FollowCategory.Following),
                },
                {
                    title: <Trans>Followers</Trans>,
                    value: FollowCategory.Followers,
                    link: getProfileUrl(profile, FollowCategory.Followers),
                },
            ]),
        [myProfile, profile],
    );

    return (
        <>
            <UnderlineTabs sticky={false} size="md">
                {tabs.map((tab) => (
                    <UnderlineTab
                        component={Link}
                        replace
                        key={tab.link}
                        href={tab.link}
                        active={tab.value === activeCategory}
                    >
                        {tab.title}
                    </UnderlineTab>
                ))}
            </UnderlineTabs>
            {children}
        </>
    );
}

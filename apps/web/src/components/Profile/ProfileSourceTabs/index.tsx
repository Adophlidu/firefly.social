'use client';

import { SORTED_PROFILE_SOURCES } from '@dimensiondev/constants/computed';
import type { ProfilePageSource } from '@dimensiondev/enums';
import { Source, STATUS } from '@dimensiondev/enums';
import { envs } from '@dimensiondev/envs/web';
import type { FireflyIdentity, FireflyProfile, WalletProfile } from '@dimensiondev/types/firefly';
import { MenuButton } from '@dimensiondev/ui/MenuButton';
import { MenuGroup } from '@dimensiondev/ui/MenuGroup';
import { Trans } from '@lingui/react/macro';
import { useQuery } from '@tanstack/react-query';
import { first } from 'lodash-es';
import { useContext, useState } from 'react';

import { MoreActionMenu } from '#/components/MoreActionMenu.js';
import { ProfileMenuItem, TopProfileMenuItem } from '#/components/Profile/ProfileSourceTabs/ProfileMenuItems.js';
import { ProfileSourceTabsContainer } from '#/components/Profile/ProfileSourceTabs/ProfileSourceTabsContainer.js';
import { TriggerButton } from '#/components/Profile/ProfileSourceTabs/TriggerButton.js';
import { useSortFireflyProfiles } from '#/components/Profile/ProfileSourceTabs/useSortFireflyProfiles.js';
import { ProfileContext } from '#/contexts/ProfileContext.js';
import { formatFireflyProfilesFromWalletProfiles } from '#/helpers/formatFireflyProfilesFromWalletProfiles.js';
import { isPrivyMPCWallet } from '#/helpers/isMPCWallet.js';
import { isSameFireflyIdentity } from '#/helpers/isSameFireflyIdentity.js';
import { stopPropagation } from '#/helpers/stopEvent.js';
import { useIsMyRelatedProfile } from '#/hooks/useIsMyRelatedProfile.js';
import { getAllRelatedProfilesWithDefault } from '#/services/getAllRelatedProfilesWithDefault.js';

export function ProfileSourceTabs({
    identity,
    identityFromUrl,
}: {
    identity: FireflyIdentity;
    identityFromUrl: FireflyIdentity;
}) {
    const { refreshedSocialProfile: socialProfile, profiles: initialProfiles } = useContext(ProfileContext);
    const [isWalletProfilesExpanded, setIsWalletProfilesExpanded] = useState(false);
    const isMyProfile = useIsMyRelatedProfile(identity.source, identity.id);
    // Firefly can't look up a Lens custom-namespace route id; the resolved identity is its address.
    const lookupIdentity = identity.source === Source.Lens ? identity : identityFromUrl;
    const { data = initialProfiles } = useQuery({
        queryKey: ['logged-in-firefly-profiles', lookupIdentity.source, lookupIdentity.id],
        enabled: isMyProfile,
        queryFn: async () => {
            try {
                const relatedProfiles = await getAllRelatedProfilesWithDefault({
                    source: lookupIdentity.source as ProfilePageSource,
                    id: lookupIdentity.id,
                });
                return formatFireflyProfilesFromWalletProfiles(relatedProfiles) as FireflyProfile[];
            } catch {
                return null;
            }
        },
        initialData: initialProfiles,
    });

    const profiles = data || initialProfiles;
    const sortFireflyProfiles = useSortFireflyProfiles();

    if (profiles.length <= 1) return null;
    const sources = SORTED_PROFILE_SOURCES.filter(
        (source) => profiles.filter((profile) => profile.identity.source === source).length,
    );
    return (
        <ProfileSourceTabsContainer>
            {sources.map((source, i) => {
                const isLast = sources.length - 1 === i;
                const currentSourceProfiles = profiles
                    .filter((profile) => profile.identity.source === source)
                    .sort((a, b) => sortFireflyProfiles(source, identity, a, b));
                const defaultProfile = first(currentSourceProfiles);
                if (!defaultProfile) return null;
                const isWalletProfile = source === Source.Wallet;
                const hasMPCWallet = isWalletProfile
                    ? currentSourceProfiles.some((profile) => {
                          const origin = profile.__origin__ as WalletProfile | undefined;
                          return !!origin && isPrivyMPCWallet(origin);
                      })
                    : false;
                const shouldCollapseWalletProfiles = isWalletProfile && hasMPCWallet && !isWalletProfilesExpanded;
                const visibleProfiles = shouldCollapseWalletProfiles
                    ? currentSourceProfiles.filter((profile) => {
                          const origin = profile.__origin__ as WalletProfile | undefined;
                          return profile.isDefault || (!!origin && isPrivyMPCWallet(origin));
                      })
                    : currentSourceProfiles;
                const collapsedProfiles = shouldCollapseWalletProfiles
                    ? currentSourceProfiles.filter((profile) => {
                          const origin = profile.__origin__ as WalletProfile | undefined;
                          return !profile.isDefault && !(origin && isPrivyMPCWallet(origin));
                      })
                    : [];
                const topProfile = defaultProfile;

                if (currentSourceProfiles.length === 1) {
                    return (
                        <TriggerButton
                            profile={topProfile}
                            identity={identity}
                            key={identity.id}
                            socialProfile={socialProfile}
                        />
                    );
                }

                return (
                    <MoreActionMenu
                        key={source}
                        loginRequired={false}
                        menuOnClick={stopPropagation}
                        menuButton={<TriggerButton profile={topProfile} identity={identity} menu isLast={isLast} />}
                        onMenuOpenChange={(open) => {
                            if (!open && isWalletProfile) setIsWalletProfilesExpanded(false);
                        }}
                    >
                        <MenuGroup
                            anchor="bottom start"
                            className="max-h-[400px] overflow-y-auto"
                            onClick={stopPropagation}
                        >
                            <TopProfileMenuItem profile={defaultProfile} identity={identity} />
                            {visibleProfiles.map((profile) => {
                                const isCurrentFireflyIdentity = isSameFireflyIdentity(
                                    profile.identity,
                                    defaultProfile.identity,
                                );
                                if (
                                    isCurrentFireflyIdentity &&
                                    envs.external.NEXT_PUBLIC_WALLET_MIX === STATUS.Disabled &&
                                    source === Source.Wallet
                                )
                                    return null;
                                if (!isWalletProfile && isCurrentFireflyIdentity) return null;
                                return <ProfileMenuItem profile={profile} key={profile.identity.id} />;
                            })}
                            {collapsedProfiles.length > 0 ? (
                                // Not a MenuItem: expanding keeps the menu open.
                                <MenuButton onClick={() => setIsWalletProfilesExpanded(true)}>
                                    <span className="font-bold leading-[22px] text-second">
                                        <Trans>View all</Trans>
                                    </span>
                                </MenuButton>
                            ) : null}
                        </MenuGroup>
                    </MoreActionMenu>
                );
            })}
        </ProfileSourceTabsContainer>
    );
}

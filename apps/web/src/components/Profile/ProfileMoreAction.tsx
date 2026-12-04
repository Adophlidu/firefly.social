'use client';

import { useRouter } from '@bprogress/next';
import { SORTED_SEARCHABLE_POST_BY_PROFILE_SOURCES } from '@dimensiondev/constants/computed';
import { SearchType, Source } from '@dimensiondev/enums';
import { SITE_URL } from '@dimensiondev/envs/web';
import { MoreIcon } from '@dimensiondev/icons/MoreIcon';
import { SearchIcon } from '@dimensiondev/icons/SearchIcon';
import type { FireflyIdentity } from '@dimensiondev/types/firefly';
import { MenuButton } from '@dimensiondev/ui/MenuButton';
import { MenuGroup } from '@dimensiondev/ui/MenuGroup';
import { cn } from '@dimensiondev/utils/cn';
import { MenuItem, type MenuProps } from '@headlessui/react';
import { Trans } from '@lingui/react/macro';
import { compact, sum } from 'lodash-es';
import { memo } from 'react';
import urlcat from 'urlcat';

import { CopyLinkButton } from '#/components/Actions/CopyLinkButton.js';
import { MuteAllByProfile } from '#/components/Actions/MuteAllProfile.js';
import { MuteProfileButton } from '#/components/Actions/MuteProfileButton.js';
import { ReportProfileButton } from '#/components/Actions/ReportProfileButton.js';
import { MoreActionMenu } from '#/components/MoreActionMenu.js';
import { getProfileUrl } from '#/helpers/getProfileUrl.js';
import { isSameFireflyIdentity } from '#/helpers/isSameFireflyIdentity.js';
import { isSameProfile } from '#/helpers/isSameProfile.js';
import { supportsMuteProfile } from '#/helpers/profileCapabilities.js';
import { resolveFireflyProfileId } from '#/helpers/resolveFireflyProfileId.js';
import { resolveSearchUrl } from '#/helpers/resolveSearchUrl.js';
import { useBlockProfile } from '#/hooks/useBlockProfile.js';
import { useCurrentFireflyProfilesAll } from '#/hooks/useCurrentFireflyProfiles.js';
import { useCurrentProfile } from '#/hooks/useCurrentProfile.js';
import { useFireflyProfileByIdentity } from '#/hooks/useFireflyProfileByIdentity.js';
import { useShareUrl } from '#/hooks/useShareUrl.js';
import { useShortShareUrl } from '#/hooks/useShortShareUrl.js';
import { useToggleMutedProfile } from '#/hooks/useToggleMutedProfile.js';
import type { Profile } from '#/providers/types/SocialMedia.js';

export interface ProfileMoreActionProps extends Omit<MenuProps<'div'>, 'className'> {
    className?: string;
    buttonClassName?: string;
    profile: Profile;
}

export const ProfileMoreAction = memo<ProfileMoreActionProps>(function ProfileMoreAction({
    className,
    profile,
    buttonClassName,
}) {
    const currentProfile = useCurrentProfile(profile.source);
    const profiles = useCurrentFireflyProfilesAll();
    const [, toggleMutedProfile] = useToggleMutedProfile(profile.source);
    const [, blockProfile] = useBlockProfile(profile.source);
    const router = useRouter();
    const profileUrl = useShareUrl(urlcat(SITE_URL, getProfileUrl(profile)));
    const { register: registerProfileLink } = useShortShareUrl(profileUrl);

    const identity = {
        id: profile.profileId,
        source: profile.source,
    };

    const isRelatedProfile = profiles.some((x) => {
        const profileId = resolveFireflyProfileId(profile);
        if (!profileId) return false;
        return isSameFireflyIdentity(x.identity, identity);
    });

    return (
        <MoreActionMenu
            source={profile.source}
            tooltip={<Trans>More</Trans>}
            button={<MoreIcon width={22} height={22} className="shrink-0" />}
            className={className}
            buttonClassName={cn(
                'size-8 justify-center rounded-lg bg-primaryBottom text-main dark:bg-white dark:bg-opacity-[0.08]',
                buttonClassName,
            )}
        >
            <MenuGroup>
                <MenuItem>
                    {({ close }) => (
                        <CopyLinkButton getLink={registerProfileLink} onClick={close}>
                            <Trans>Copy link to profile</Trans>
                        </CopyLinkButton>
                    )}
                </MenuItem>

                {!isSameProfile(currentProfile, profile) ? (
                    <>
                        {!isRelatedProfile ? (
                            <>
                                {profile.source === Source.Lens ? (
                                    <MenuItem>
                                        {({ close }) => <ReportProfileButton onConfirm={close} profile={profile} />}
                                    </MenuItem>
                                ) : null}
                                {supportsMuteProfile(profile.source) ? (
                                    <MenuItem>
                                        {({ close }) => (
                                            <MuteProfileButton
                                                onConfirm={close}
                                                onBlock={blockProfile}
                                                profile={profile}
                                                onToggle={toggleMutedProfile}
                                            />
                                        )}
                                    </MenuItem>
                                ) : null}
                                {/* MenuItem must stay at this level: mobile MoreActionMenu flattens
                                    headless MenuItem nodes for the sheet and cannot see through a wrapper. */}
                                <MenuItem>
                                    {({ close }) => (
                                        <MuteAllByProfileRow profile={profile} identity={identity} onClose={close} />
                                    )}
                                </MenuItem>
                            </>
                        ) : null}
                        {SORTED_SEARCHABLE_POST_BY_PROFILE_SOURCES.includes(profile.source) ? (
                            <>
                                <MenuItem>
                                    {({ close }) => (
                                        <MenuButton
                                            onClick={() => {
                                                close();
                                                router.push(
                                                    resolveSearchUrl(
                                                        `from: ${profile.handle} `,
                                                        SearchType.Posts,
                                                        profile.source,
                                                    ),
                                                );
                                            }}
                                        >
                                            <SearchIcon width={18} height={18} />
                                            <span className="font-bold leading-[22px] text-main">
                                                <Trans>Search in profile</Trans>
                                            </span>
                                        </MenuButton>
                                    )}
                                </MenuItem>
                            </>
                        ) : null}
                    </>
                ) : null}
            </MenuGroup>
        </MoreActionMenu>
    );
});

function MuteAllByProfileRow({
    profile,
    identity,
    onClose,
}: {
    profile: Profile;
    identity: FireflyIdentity;
    onClose: () => void;
}) {
    const { data } = useFireflyProfileByIdentity(identity);
    const profileCount = sum(
        compact([
            data?.twitterProfiles?.length,
            data?.bskyProfiles?.length,
            data?.farcasterProfiles?.length,
            data?.lensProfilesV3?.length,
            data?.walletProfiles?.length,
            data?.solanaWalletProfiles?.length,
        ]),
    );
    const fireflyProfile = data?.account;
    const noFireflyAccount =
        !fireflyProfile || (!fireflyProfile?.displayName && !fireflyProfile?.avatar) || !fireflyProfile?.uid;
    return (
        <MuteAllByProfile
            className={cn({ hidden: !noFireflyAccount || profileCount <= 1 })}
            profile={profile}
            onClose={onClose}
        />
    );
}

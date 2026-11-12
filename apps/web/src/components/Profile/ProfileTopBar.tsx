'use client';

import { NetworkType, PageRoute, Source } from '@dimensiondev/enums';
import { useIntersectionObserver } from '@dimensiondev/hooks/useIntersectionObserver';
import { SettingsIcon } from '@dimensiondev/icons/SettingsIcon';
import type { FireflyIdentity, FireflyProfile, WalletProfile } from '@dimensiondev/types/firefly';
import { EnsName } from '@dimensiondev/ui/EnsName';
import { Tooltip } from '@dimensiondev/ui/Tooltip';
import { cn } from '@dimensiondev/utils/cn';
import { getEnsNameFromWalletProfile } from '@dimensiondev/web3/resolvers/getEnsNameFromWalletProfile';
import { formatAddress } from '@dimensiondev/web3/utils/formatAddress';
import { getAddressType } from '@dimensiondev/web3/utils/getAddressType';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { useContext, useEffect, useMemo } from 'react';

import { DETAIL_HEADER_ACTION_CLASS_NAME, DetailHeader } from '#/components/DetailHeader.js';
import { Link } from '#/components/Link.js';
import { FireflyAccountMoreButton } from '#/components/Profile/FireflyAccountMoreButton.js';
import { ProfileAction } from '#/components/Profile/ProfileAction.js';
import { ShareButton } from '#/components/Profile/ShareButton.js';
import { PROFILE_ACTION_ID } from '#/components/Profile/SocialProfileInfo.js';
import { TipsButton } from '#/components/Profile/TipsButton.js';
import { WalletActions } from '#/components/Profile/WalletActions.js';
import { ProfileContext } from '#/contexts/ProfileContext.js';
import { isRequestedLoginSource } from '#/helpers/isRequestedLoginSource.js';
import { narrowToSocialSource } from '#/helpers/narrowToSocialSource.js';
import { resolveFireflyProfileId } from '#/helpers/resolveFireflyProfileId.js';
import { useCurrentProfilesAll } from '#/hooks/useCurrentProfile.js';
import { useIsLogin } from '#/hooks/useIsLogin.js';

interface Props {
    identity: FireflyIdentity;
    walletProfile?: WalletProfile | null;
}

function useIsCurrentProfile(profiles: FireflyProfile[]) {
    const allCurrentProfiles = useCurrentProfilesAll();
    return useMemo(
        () =>
            profiles.some((x) =>
                Object.values(allCurrentProfiles).some(
                    (currentProfile) =>
                        x.identity.source === currentProfile?.source &&
                        (x.identity.id === currentProfile.profileId ||
                            x.identity.id === resolveFireflyProfileId(currentProfile)),
                ),
            ),
        [allCurrentProfiles, profiles],
    );
}

/** The sticky profile title bar. The name and follow action appear once the profile card scrolls away. */
export function ProfileTopBar({ identity, walletProfile }: Props) {
    const { refreshedSocialProfile: socialProfile, profiles } = useContext(ProfileContext);
    const isCurrentProfile = useIsCurrentProfile(profiles);
    const isLogin = useIsLogin(narrowToSocialSource(identity.source));

    const title = useMemo(() => {
        if (walletProfile) {
            const ensName = getEnsNameFromWalletProfile(walletProfile);
            return ensName ? <EnsName ens={ensName} /> : formatAddress(walletProfile.address, 4, undefined, false);
        }
        if (isRequestedLoginSource(identity.source) && !isLogin) return <Trans>Sign in to unlock</Trans>;
        return socialProfile?.displayName;
    }, [walletProfile, identity.source, isLogin, socialProfile?.displayName]);

    // Both info cards render their action row with this id.
    const [profileActionRef, profileActionEntry] = useIntersectionObserver({
        threshold: 0.5,
        rootMargin: '-60px 0px 0px',
    });
    useEffect(() => {
        const element = document.getElementById(PROFILE_ACTION_ID);
        if (element) profileActionRef(element);
    }, [profileActionRef, socialProfile, walletProfile]);
    const collapsed = !!profileActionEntry && !profileActionEntry.isIntersecting;

    const profileAction =
        identity.source === Source.Wallet && walletProfile ? (
            getAddressType(identity.id) === NetworkType.Ethereum ? (
                <WalletActions profile={walletProfile} />
            ) : null
        ) : socialProfile ? (
            <ProfileAction profile={socialProfile} />
        ) : null;

    const handle = socialProfile?.handle ?? walletProfile?.primary_ens ?? walletProfile?.address;

    return (
        <DetailHeader
            title={
                <span className={cn('transform-gpu duration-200', { 'opacity-0': !collapsed })}>{title ?? '-'}</span>
            }
            bordered={false}
            className="z-navbar"
            actions={
                <>
                    {profileAction ? (
                        <div
                            className={cn('mr-1 flex shrink-0 transform-gpu gap-2 duration-200', {
                                'pointer-events-none opacity-0': !collapsed,
                            })}
                        >
                            {profileAction}
                        </div>
                    ) : null}
                    {isCurrentProfile ? (
                        <>
                            <Tooltip content={t`Connected accounts`} placement="top">
                                <Link
                                    href={PageRoute.SettingConnected}
                                    aria-label={t`Connected accounts`}
                                    className={cn('inline-flex items-center', DETAIL_HEADER_ACTION_CLASS_NAME)}
                                >
                                    <SettingsIcon width={20} height={20} />
                                </Link>
                            </Tooltip>
                            {socialProfile ? <ShareButton profile={socialProfile} /> : null}
                        </>
                    ) : socialProfile || walletProfile ? (
                        <>
                            <TipsButton identity={identity} profiles={profiles} handle={handle} />
                            {socialProfile ? (
                                <FireflyAccountMoreButton profile={socialProfile} profiles={profiles} />
                            ) : walletProfile ? (
                                <FireflyAccountMoreButton walletProfile={walletProfile} profiles={profiles} />
                            ) : null}
                        </>
                    ) : null}
                </>
            }
        />
    );
}

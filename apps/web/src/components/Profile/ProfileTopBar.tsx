'use client';

import { NetworkType, PageRoute, Source } from '@dimensiondev/enums';
import { useIntersectionObserver } from '@dimensiondev/hooks/useIntersectionObserver';
import { MenuIcon } from '@dimensiondev/icons/MenuIcon';
import { SettingsIcon } from '@dimensiondev/icons/SettingsIcon';
import type { FireflyIdentity, FireflyProfile, WalletProfile } from '@dimensiondev/types/firefly';
import { DETAIL_PAGE_HEADER_OUTLINED_ACTION_CLASS_NAME } from '@dimensiondev/ui/DetailPageHeader';
import { EnsName } from '@dimensiondev/ui/EnsName';
import { IconButton } from '@dimensiondev/ui/IconButton';
import { Tooltip } from '@dimensiondev/ui/Tooltip';
import { cn } from '@dimensiondev/utils/cn';
import { getEnsNameFromWalletProfile } from '@dimensiondev/web3/resolvers/getEnsNameFromWalletProfile';
import { formatAddress } from '@dimensiondev/web3/utils/formatAddress';
import { getAddressType } from '@dimensiondev/web3/utils/getAddressType';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { type ReactNode, useContext, useEffect, useMemo } from 'react';

import { AskChatButton } from '#/components/AskChatButton.js';
import {
    DETAIL_HEADER_ACTION_CLASS_NAME,
    DETAIL_HEADER_GHOST_ACTION_CLASS_NAME,
    DetailHeader,
} from '#/components/DetailHeader.js';
import { Link } from '#/components/Link.js';
import { ProfileAction } from '#/components/Profile/ProfileAction.js';
import { ProfileMoreAction } from '#/components/Profile/ProfileMoreAction.js';
import { ShareButton } from '#/components/Profile/ShareButton.js';
import { PROFILE_ACTION_SELECTOR } from '#/components/Profile/SocialProfileInfo.js';
import { TipsButton } from '#/components/Profile/TipsButton.js';
import { WalletActions } from '#/components/Profile/WalletActions.js';
import { WalletMoreAction } from '#/components/Profile/WalletMoreAction.js';
import { ProfileContext } from '#/contexts/ProfileContext.js';
import { getProfileUrl } from '#/helpers/getProfileUrl.js';
import { isRequestedLoginSource } from '#/helpers/isRequestedLoginSource.js';
import { isSameProfile } from '#/helpers/isSameProfile.js';
import { narrowToSocialSource } from '#/helpers/narrowToSocialSource.js';
import { resolveFireflyProfileId } from '#/helpers/resolveFireflyProfileId.js';
import { canAskChatAboutProfile, profileToChatClientTool, walletToChatClientTool } from '#/helpers/toChatClientTool.js';
import { useCurrentProfilesAll } from '#/hooks/useCurrentProfile.js';
import { useIsLogin } from '#/hooks/useIsLogin.js';
import type { Profile } from '#/providers/types/SocialMedia.js';
import { useNavigatorState } from '#/store/useNavigatorStore.js';

interface Props {
    identity: FireflyIdentity;
    walletProfile?: WalletProfile | null;
    /** Overrides the name derived from the social or wallet profile (the Firefly tab has neither). */
    title?: ReactNode;
    /** Site-relative URL the Share button copies; defaults to the social profile's URL. */
    sharePath?: string;
    /** Round outlined header buttons in a 64px bar (the Firefly profile design). */
    outlined?: boolean;
}

/**
 * Whether the page is one of the signed-in user's own profiles. The social profile is checked directly
 * so ownership is known as soon as it loads, not only once the Firefly identity list matches.
 */
function useIsCurrentProfile(profiles: FireflyProfile[], socialProfile: Profile | null) {
    const allCurrentProfiles = useCurrentProfilesAll();
    return useMemo(
        () =>
            Object.values(allCurrentProfiles).some((currentProfile) => isSameProfile(currentProfile, socialProfile)) ||
            profiles.some((x) =>
                Object.values(allCurrentProfiles).some(
                    (currentProfile) =>
                        x.identity.source === currentProfile?.source &&
                        (x.identity.id === currentProfile.profileId ||
                            x.identity.id === resolveFireflyProfileId(currentProfile)),
                ),
            ),
        [allCurrentProfiles, profiles, socialProfile],
    );
}

/** The sticky profile title bar. The name and follow action appear once the profile card scrolls away. */
export function ProfileTopBar({ identity, walletProfile, title: titleOverride, sharePath, outlined = false }: Props) {
    const { refreshedSocialProfile: socialProfile, profiles, isRefreshing } = useContext(ProfileContext);
    const isCurrentProfile = useIsCurrentProfile(profiles, socialProfile);
    const { updateSidebarOpen } = useNavigatorState();
    const isLogin = useIsLogin(narrowToSocialSource(identity.source));

    const title = useMemo(() => {
        if (titleOverride) return titleOverride;
        if (walletProfile) {
            const ensName = getEnsNameFromWalletProfile(walletProfile);
            return ensName ? <EnsName ens={ensName} /> : formatAddress(walletProfile.address, 4, undefined, false);
        }
        if (isRequestedLoginSource(identity.source) && !isLogin) return <Trans>Sign in to unlock</Trans>;
        return socialProfile?.displayName;
    }, [titleOverride, walletProfile, identity.source, isLogin, socialProfile?.displayName]);

    // The info cards mark their action row; hidden (Activity-preserved) profile pages keep theirs, so watch the visible one.
    const [profileActionRef, profileActionEntry] = useIntersectionObserver({
        threshold: 0.5,
        // The title bar's height: the card counts as scrolled away once it slides under the bar.
        rootMargin: outlined ? '-64px 0px 0px' : '-60px 0px 0px',
    });
    useEffect(() => {
        // `offsetParent` is null inside a `display: none` ancestor.
        const element = Array.from(document.querySelectorAll<HTMLElement>(PROFILE_ACTION_SELECTOR)).find(
            (x) => x.offsetParent !== null,
        );
        if (!element) return;
        profileActionRef(element);
        // Stop observing while Activity hides this page; a display:none card would report "scrolled away".
        return () => {
            profileActionRef(null);
        };
    }, [profileActionRef, socialProfile, walletProfile]);
    // A zero-size rect is an entry recorded while the page was hidden; it would flash the name and follow button on back.
    const collapsed =
        !!profileActionEntry && !profileActionEntry.isIntersecting && profileActionEntry.boundingClientRect.height > 0;

    const profileAction =
        identity.source === Source.Wallet && walletProfile ? (
            getAddressType(identity.id) === NetworkType.Ethereum ? (
                <WalletActions profile={walletProfile} />
            ) : null
        ) : socialProfile ? (
            <ProfileAction profile={socialProfile} compact />
        ) : null;

    const isHackedWallet = !socialProfile && !!walletProfile?.hacked;
    const handle = socialProfile?.handle ?? walletProfile?.primary_ens ?? walletProfile?.address;
    const resolvedSharePath = sharePath ?? (socialProfile ? getProfileUrl(socialProfile) : undefined);

    return (
        <DetailHeader
            title={
                // The span truncates itself: an ellipsis drawn by the h2 would stay visible while the name is faded out.
                <span className={cn('block transform-gpu truncate duration-200', { 'opacity-0': !collapsed })}>
                    {title ?? '-'}
                </span>
            }
            bordered={false}
            outlined={outlined}
            className="z-navbar"
            // Own profile is a sidebar destination: open the drawer instead of going back (phones only).
            enableBack={!isCurrentProfile}
            leading={
                isCurrentProfile ? (
                    <IconButton
                        icon={MenuIcon}
                        label={t`Menu`}
                        size={outlined ? 'md' : 'lg'}
                        shape={outlined ? 'circle' : 'square'}
                        className={cn(
                            'shrink-0 md:hidden',
                            outlined ? DETAIL_PAGE_HEADER_OUTLINED_ACTION_CLASS_NAME : '-ml-1.5',
                        )}
                        onClick={() => updateSidebarOpen(true)}
                    />
                ) : undefined
            }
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
                    {/* Hold the owner / visitor actions while the profile refreshes so they don't swap mid-load. */}
                    {isRefreshing && !isCurrentProfile ? null : isCurrentProfile ? (
                        <>
                            <Tooltip content={t`Connected accounts`} placement="top">
                                <Link
                                    href={PageRoute.SettingConnected}
                                    aria-label={t`Connected accounts`}
                                    className={cn(
                                        'inline-flex items-center',
                                        DETAIL_HEADER_ACTION_CLASS_NAME,
                                        outlined ? DETAIL_PAGE_HEADER_OUTLINED_ACTION_CLASS_NAME : null,
                                    )}
                                >
                                    <SettingsIcon width={20} height={20} />
                                </Link>
                            </Tooltip>
                            {resolvedSharePath ? (
                                <ShareButton
                                    path={resolvedSharePath}
                                    className={outlined ? DETAIL_PAGE_HEADER_OUTLINED_ACTION_CLASS_NAME : undefined}
                                />
                            ) : null}
                        </>
                    ) : socialProfile || walletProfile ? (
                        <>
                            {socialProfile && canAskChatAboutProfile(socialProfile) ? (
                                <AskChatButton
                                    kind="profile"
                                    pageContext
                                    getTool={() => profileToChatClientTool(socialProfile)}
                                    buttonClassName={DETAIL_HEADER_GHOST_ACTION_CLASS_NAME}
                                />
                            ) : walletProfile && !isHackedWallet ? (
                                <AskChatButton
                                    kind="wallet"
                                    pageContext
                                    getTool={() => walletToChatClientTool(walletProfile.address)}
                                    buttonClassName={DETAIL_HEADER_GHOST_ACTION_CLASS_NAME}
                                />
                            ) : null}
                            {/* A compromised wallet gets no tips or More entry (FW-8410). */}
                            {isHackedWallet ? null : (
                                <TipsButton identity={identity} profiles={profiles} handle={handle} />
                            )}
                            {/* The platform's own menu (FW-8362: mute / report / copy link / search in profile). */}
                            {socialProfile ? (
                                <ProfileMoreAction
                                    profile={socialProfile}
                                    buttonClassName={DETAIL_HEADER_GHOST_ACTION_CLASS_NAME}
                                />
                            ) : walletProfile && !isHackedWallet ? (
                                <WalletMoreAction
                                    profile={walletProfile}
                                    buttonClassName={DETAIL_HEADER_GHOST_ACTION_CLASS_NAME}
                                />
                            ) : null}
                        </>
                    ) : null}
                </>
            }
        />
    );
}

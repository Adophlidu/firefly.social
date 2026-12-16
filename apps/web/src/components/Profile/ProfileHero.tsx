'use client';

import type { ProfilePageSource } from '@dimensiondev/enums';
import { Source } from '@dimensiondev/enums';
import type { FireflyAccountProfile, FireflyIdentity, WalletProfile } from '@dimensiondev/types/firefly';
import { Avatar } from '@dimensiondev/ui/Avatar';
import { cn } from '@dimensiondev/utils/cn';
import { useContext } from 'react';

import { Image } from '#/components/Image.js';
import { ProfileSourceTabs } from '#/components/Profile/ProfileSourceTabs/index.js';
import { ProfileBadges } from '#/components/ProfileBadges/index.js';
import {
    ProfileBadgePlacement,
    ProfileBadgeSurface,
    type ProfileBadgeTarget,
} from '#/components/ProfileBadges/types.js';
import { ProfileContext } from '#/contexts/ProfileContext.js';
import { getStampAvatarByProfileId } from '#/helpers/getStampAvatarByProfileId.js';
import { useWalletRisk } from '#/hooks/useWalletRisk.js';
import { getLargeTwitterAvatar } from '#/providers/twitter/getLargeTwitterAvatar.js';
import type { Profile } from '#/providers/types/SocialMedia.js';

const AVATAR_SIZE = 88;
const FIREFLY_BANNER = '/image/firefly-profile-banner.png';

function resolveAvatar(socialProfile: Profile | null, walletProfile?: WalletProfile | null) {
    if (walletProfile) return walletProfile.avatar ?? getStampAvatarByProfileId(Source.Wallet, walletProfile.address);
    if (!socialProfile) return null;
    if (socialProfile.source === Source.Twitter) return getLargeTwitterAvatar(socialProfile.pfp);
    return socialProfile.pfp || getStampAvatarByProfileId(socialProfile.source, socialProfile.profileId);
}

function resolveBadgeTarget(
    source: ProfilePageSource | Source.Firefly,
    identity: FireflyIdentity,
    socialProfile: Profile | null,
    walletProfile?: WalletProfile | null,
): ProfileBadgeTarget | null {
    if (source === Source.Firefly) return { type: 'firefly', uid: identity.id };
    if (source === Source.WalletMix) return { type: 'wallet', address: identity.id };
    if (walletProfile) return { type: 'wallet', address: walletProfile.address };
    return socialProfile ? { type: 'profile', profile: socialProfile } : null;
}

/** Banner, overlapping avatar and the platform icons of the profile page. */
export function ProfileHero({
    source,
    identity,
    identityFromUrl,
    walletProfile,
    fireflyAccount,
}: {
    source: ProfilePageSource | Source.Firefly;
    identity: FireflyIdentity;
    identityFromUrl: FireflyIdentity;
    walletProfile?: WalletProfile | null;
    /** The linked Firefly account, if any; on the Firefly tab it also supplies the avatar. */
    fireflyAccount?: FireflyAccountProfile | null;
}) {
    const { refreshedSocialProfile: socialProfile } = useContext(ProfileContext);
    const { isHacked, isRisky } = useWalletRisk(source === Source.Wallet ? walletProfile : null);
    const isDanger = isHacked || isRisky;
    const avatar =
        source === Source.Firefly
            ? fireflyAccount?.avatar || getStampAvatarByProfileId(Source.Firefly, identity.id)
            : source === Source.WalletMix
              ? getStampAvatarByProfileId(Source.Wallet, identity.id)
              : resolveAvatar(socialProfile, walletProfile);
    const badgeTarget = resolveBadgeTarget(source, identity, socialProfile, walletProfile);

    return (
        <div className="relative z-30">
            <div
                className={cn('relative aspect-[3/1] max-h-52 w-full overflow-hidden', {
                    'bg-highlight/40': source === Source.Firefly,
                    'bg-farcasterBg': source === Source.Farcaster,
                    'bg-lensBg': source === Source.Lens,
                    'bg-xBg': source === Source.Twitter,
                    'bg-bskyBg': source === Source.Bsky,
                    'bg-walletBg': source === Source.WalletMix || (source === Source.Wallet && !isDanger),
                    'bg-dangerBg': source === Source.Wallet && isDanger,
                })}
            >
                {source === Source.Firefly ? (
                    <Image src={FIREFLY_BANNER} alt="" fill priority sizes="624px" className="object-cover" />
                ) : avatar && !(source === Source.Wallet && isDanger) ? (
                    // The blurred avatar backdrop of the previous profile header; the platform color shows while it loads.
                    // A small source is enough under the blur; scale-125 hides the blur's soft edges.
                    <Image
                        src={avatar}
                        alt=""
                        fill
                        sizes="160px"
                        fallback={false}
                        className="scale-125 transform-gpu object-cover blur-md"
                    />
                ) : null}
            </div>
            <div className="flex items-end justify-between gap-4 px-6">
                <div
                    className="relative z-10 -mt-11 shrink-0 rounded-full bg-primaryBottom"
                    style={{ width: AVATAR_SIZE, height: AVATAR_SIZE }}
                >
                    {avatar ? (
                        <Avatar
                            src={avatar}
                            alt=""
                            size={AVATAR_SIZE}
                            className="rounded-full border-2 border-primaryBottom"
                        />
                    ) : null}
                    {avatar && badgeTarget ? (
                        <ProfileBadges
                            surface={ProfileBadgeSurface.ProfilePage}
                            placement={ProfileBadgePlacement.Avatar}
                            target={badgeTarget}
                        />
                    ) : null}
                </div>
                <div className="min-w-0 pb-1">
                    <ProfileSourceTabs
                        identity={identity}
                        identityFromUrl={identityFromUrl}
                        fireflyAccount={fireflyAccount}
                    />
                </div>
            </div>
        </div>
    );
}

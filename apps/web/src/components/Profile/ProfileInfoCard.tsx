'use client';

import type { ProfilePageSource } from '@dimensiondev/enums';
import { Source } from '@dimensiondev/enums';
import type { WalletProfile } from '@dimensiondev/types/firefly';
import { classNames } from '@dimensiondev/utils/classNames';
import { useContext } from 'react';

import { SocialProfileInfo } from '#/components/Profile/SocialProfileInfo.js';
import { WalletInfo } from '#/components/Profile/WalletInfo.js';
import { WalletMixInfo } from '#/components/Profile/WalletMixInfo.js';
import { ProfileContext } from '#/contexts/ProfileContext.js';
import { useWalletRisk } from '#/hooks/useWalletRisk.js';

interface Props {
    walletProfile?: WalletProfile | null;
    source: ProfilePageSource;
    hasFireflyAccount?: boolean;
}

export function ProfileInfoCard({ walletProfile, source, hasFireflyAccount }: Props) {
    const { refreshedSocialProfile: socialProfile, profiles } = useContext(ProfileContext);
    const { isHacked, isRisky } = useWalletRisk(source === Source.Wallet ? walletProfile : null);
    const isDanger = isHacked || isRisky;

    return (
        <div
            className={classNames('relative z-30 mx-4 mb-2 rounded-lg', {
                'bg-farcasterBg': source === Source.Farcaster,
                'bg-lensBg': source === Source.Lens,
                'bg-xBg': source === Source.Twitter,
                'bg-bskyBg': source === Source.Bsky,
                'bg-walletBg': source === Source.WalletMix || (source === Source.Wallet && !isDanger),
                'bg-dangerBg': source === Source.Wallet && isDanger,
            })}
        >
            {profiles && source === Source.WalletMix ? (
                <WalletMixInfo profiles={profiles} hasFireflyAccount={hasFireflyAccount} />
            ) : walletProfile ? (
                <WalletInfo profile={walletProfile} />
            ) : socialProfile ? (
                <SocialProfileInfo profile={socialProfile} />
            ) : null}
        </div>
    );
}

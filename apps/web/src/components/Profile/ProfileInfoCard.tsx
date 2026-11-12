'use client';

import type { ProfilePageSource } from '@dimensiondev/enums';
import { Source } from '@dimensiondev/enums';
import type { WalletProfile } from '@dimensiondev/types/firefly';
import { type ReactNode, useContext } from 'react';

import { SocialProfileInfo } from '#/components/Profile/SocialProfileInfo.js';
import { WalletInfo } from '#/components/Profile/WalletInfo.js';
import { WalletMixInfo } from '#/components/Profile/WalletMixInfo.js';
import { ProfileContext } from '#/contexts/ProfileContext.js';

interface Props {
    walletProfile?: WalletProfile | null;
    source: ProfilePageSource;
    hasFireflyAccount?: boolean;
    /** Rendered after the name when the platform has several linked accounts. */
    accountSwitcher?: ReactNode;
}

export function ProfileInfoCard({ walletProfile, source, hasFireflyAccount, accountSwitcher }: Props) {
    const { refreshedSocialProfile: socialProfile, profiles } = useContext(ProfileContext);

    return (
        <div className="relative z-30 px-6 pb-4 pt-2">
            {profiles && source === Source.WalletMix ? (
                <WalletMixInfo profiles={profiles} hasFireflyAccount={hasFireflyAccount} />
            ) : walletProfile ? (
                <WalletInfo profile={walletProfile} accountSwitcher={accountSwitcher} />
            ) : socialProfile ? (
                <SocialProfileInfo profile={socialProfile} accountSwitcher={accountSwitcher} />
            ) : null}
        </div>
    );
}

'use client';

import { Source } from '@dimensiondev/enums';
import type { FireflyAccountProfile, FireflyProfile, WalletProfiles } from '@dimensiondev/types/firefly';
import { t } from '@lingui/core/macro';
import { type ReactNode, useMemo } from 'react';

import { FireflyAccountCard } from '#/components/FireflyProfile/FireflyAccountCard.js';
import { FireflyProfileTabs } from '#/components/FireflyProfile/FireflyProfileTabs.js';
import { ProfileHero } from '#/components/Profile/ProfileHero.js';
import { useClearProfileSwitch } from '#/components/Profile/ProfileSwitchFallback.js';
import { ProfileTopBar } from '#/components/Profile/ProfileTopBar.js';
import { FireflyProfileContext } from '#/contexts/FireflyProfileContext.js';
import { ProfileContextProvider } from '#/contexts/ProfileContext.js';
import { formatFireflyProfilesFromWalletProfiles } from '#/helpers/formatFireflyProfilesFromWalletProfiles.js';
import { getFireflyAccountWallets } from '#/helpers/getFireflyAccountWallets.js';
import { getFireflyProfileUrl } from '#/helpers/getFireflyProfileUrl.js';
import { useChatPageContext } from '#/hooks/useChatPageContext.js';
import { useCurrentFireflyAccountUID } from '#/hooks/useCurrentFireflyAccountUID.js';

const OWN_PROFILE_CONTEXT = { kind: 'ownProfile' } as const;

// Not `memo()`: a server component renders this, and a memo client component there is remounted
// with every RSC payload, which drops the state Next kept in the hidden page (#12805).
export function FireflyProfileLayout({
    account,
    relatedProfile,
    children,
}: {
    account: FireflyAccountProfile;
    relatedProfile: WalletProfiles;
    children: ReactNode;
}) {
    useClearProfileSwitch();
    const uid = account.uid;
    const currentUid = useCurrentFireflyAccountUID();
    const identity = useMemo(() => ({ source: Source.Firefly, id: uid }), [uid]);
    const profiles = useMemo(
        () => formatFireflyProfilesFromWalletProfiles(relatedProfile) as FireflyProfile[],
        [relatedProfile],
    );
    const contextValue = useMemo(
        () => ({
            uid,
            ...getFireflyAccountWallets(relatedProfile),
            lensAccount: relatedProfile.fireflyLens?.[0]?.id ?? null,
            isOwner: !!currentUid && currentUid === uid,
        }),
        [uid, relatedProfile, currentUid],
    );

    // The Firefly tab has no "Ask Firefly AI" entity of its own. The owner gets questions about their
    // own account, which need no card. A visitor gets none: no card stands for a whole Firefly account.
    useChatPageContext(contextValue.isOwner ? OWN_PROFILE_CONTEXT : null);

    return (
        <ProfileContextProvider
            profiles={profiles}
            identity={identity}
            socialProfile={null}
            enableProfileRefresh={false}
        >
            <FireflyProfileContext value={contextValue}>
                <ProfileTopBar
                    identity={identity}
                    title={account.displayName || t`Firefly User`}
                    sharePath={getFireflyProfileUrl(uid)}
                />
                <ProfileHero
                    source={Source.Firefly}
                    identity={identity}
                    identityFromUrl={identity}
                    fireflyAccount={account}
                />
                <FireflyAccountCard account={account} />
                <FireflyProfileTabs uid={uid} />
                {children}
            </FireflyProfileContext>
        </ProfileContextProvider>
    );
}

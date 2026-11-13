'use client';

import { type ProfilePageSource, Source } from '@dimensiondev/enums';
import type { FireflyAccountProfile, FireflyIdentity } from '@dimensiondev/types/firefly';
import { first } from 'lodash-es';
import { useContext } from 'react';

import { FireflyTriggerButton, TriggerButton } from '#/components/Profile/ProfileSourceTabs/TriggerButton.js';
import {
    isActiveSourceGroup,
    useProfileSourceGroups,
} from '#/components/Profile/ProfileSourceTabs/useProfileSourceGroups.js';
import { ProfileContext } from '#/contexts/ProfileContext.js';
import { useProfileSwitchStore } from '#/store/useProfileSwitchStore.js';

/** One icon per linked platform, Firefly first; the active one is filled. Switching accounts of one platform lives in ProfileAccountSwitcher. */
export function ProfileSourceTabs({
    identity,
    identityFromUrl,
    fireflyAccount,
}: {
    identity: FireflyIdentity;
    identityFromUrl: FireflyIdentity;
    /** The linked Firefly account; omitted when the profile has none. */
    fireflyAccount?: FireflyAccountProfile | null;
}) {
    const { profiles } = useContext(ProfileContext);
    const startSwitch = useProfileSwitchStore((state) => state.start);
    const groups = useProfileSourceGroups(identity, identityFromUrl);
    const fireflyUid = fireflyAccount?.uid;
    const count = groups.reduce((total, group) => total + group.profiles.length, 0) + (fireflyUid ? 1 : 0);
    if (count <= 1) return null;

    // Remembered for the loading fallback, which keeps this header in place while the next tab loads.
    const onSwitch = (source: ProfilePageSource | Source.Firefly, target: FireflyIdentity) => {
        const active =
            source === Source.Firefly ? identity.source === Source.Firefly : isActiveSourceGroup(source, identity);
        if (active) return;
        startSwitch({
            source,
            identity: target,
            profiles,
            fireflyAccount: fireflyAccount ?? null,
        });
    };

    return (
        <div className="flex flex-wrap justify-end gap-2">
            {fireflyUid ? (
                <FireflyTriggerButton
                    uid={fireflyUid}
                    identity={identity}
                    onClick={() => onSwitch(Source.Firefly, { source: Source.Firefly, id: fireflyUid })}
                />
            ) : null}
            {groups.map(({ source, profiles }) => {
                const profile = first(profiles);
                if (!profile) return null;
                return (
                    <TriggerButton
                        key={source}
                        profile={profile}
                        identity={identity}
                        onClick={() => onSwitch(source, profile.identity)}
                    />
                );
            })}
        </div>
    );
}

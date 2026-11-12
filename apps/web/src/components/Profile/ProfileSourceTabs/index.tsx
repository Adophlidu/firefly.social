'use client';

import type { FireflyIdentity } from '@dimensiondev/types/firefly';
import { first } from 'lodash-es';

import { FireflyTriggerButton, TriggerButton } from '#/components/Profile/ProfileSourceTabs/TriggerButton.js';
import { useProfileSourceGroups } from '#/components/Profile/ProfileSourceTabs/useProfileSourceGroups.js';

/** One icon per linked platform, Firefly first; the active one is filled. Switching accounts of one platform lives in ProfileAccountSwitcher. */
export function ProfileSourceTabs({
    identity,
    identityFromUrl,
    fireflyUid,
}: {
    identity: FireflyIdentity;
    identityFromUrl: FireflyIdentity;
    /** The linked Firefly account; omitted when the profile has none. */
    fireflyUid?: string | null;
}) {
    const groups = useProfileSourceGroups(identity, identityFromUrl);
    const count = groups.reduce((total, group) => total + group.profiles.length, 0) + (fireflyUid ? 1 : 0);
    if (count <= 1) return null;

    return (
        <div className="flex flex-wrap justify-end gap-2">
            {fireflyUid ? <FireflyTriggerButton uid={fireflyUid} identity={identity} /> : null}
            {groups.map(({ source, profiles }) => {
                const profile = first(profiles);
                if (!profile) return null;
                return <TriggerButton key={source} profile={profile} identity={identity} />;
            })}
        </div>
    );
}

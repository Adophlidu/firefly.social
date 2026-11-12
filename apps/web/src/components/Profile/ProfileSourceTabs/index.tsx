'use client';

import type { FireflyIdentity } from '@dimensiondev/types/firefly';
import { first } from 'lodash-es';

import { TriggerButton } from '#/components/Profile/ProfileSourceTabs/TriggerButton.js';
import { useProfileSourceGroups } from '#/components/Profile/ProfileSourceTabs/useProfileSourceGroups.js';

/** One icon per linked platform; the active one is filled. Switching accounts of one platform lives in ProfileAccountSwitcher. */
export function ProfileSourceTabs({
    identity,
    identityFromUrl,
}: {
    identity: FireflyIdentity;
    identityFromUrl: FireflyIdentity;
}) {
    const groups = useProfileSourceGroups(identity, identityFromUrl);
    if (groups.reduce((total, group) => total + group.profiles.length, 0) <= 1) return null;

    return (
        <div className="flex flex-wrap justify-end gap-2">
            {groups.map(({ source, profiles }) => {
                const profile = first(profiles);
                if (!profile) return null;
                return <TriggerButton key={source} profile={profile} identity={identity} />;
            })}
        </div>
    );
}

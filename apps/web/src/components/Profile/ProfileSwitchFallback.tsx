'use client';

import { Loading } from '@dimensiondev/ui/Loading';
import { memo, type ReactNode, useEffect } from 'react';

import { DetailHeader } from '#/components/DetailHeader.js';
import { ProfileHero } from '#/components/Profile/ProfileHero.js';
import { ProfileContextProvider } from '#/contexts/ProfileContext.js';
import { isFreshProfileSwitch, useProfileSwitchStore } from '#/store/useProfileSwitchStore.js';

/**
 * The loading state of a profile page. After a platform tab click it keeps the header
 * (top bar, banner, avatar slot and platform icons) in place and only the content below loads.
 */
export const ProfileSwitchFallback = memo(function ProfileSwitchFallback({
    className,
    idle,
}: {
    className?: string;
    /** Shown when no platform switch is pending; defaults to a plain spinner. */
    idle?: ReactNode;
}) {
    const pending = useProfileSwitchStore((state) => state.pending);
    if (!pending || !isFreshProfileSwitch(pending)) return idle ?? <Loading className={className} />;

    return (
        <ProfileContextProvider
            profiles={pending.profiles}
            identity={pending.identity}
            socialProfile={null}
            enableProfileRefresh={false}
        >
            <DetailHeader bordered={false} className="z-navbar w-full" />
            <div className="w-full">
                <ProfileHero
                    source={pending.source}
                    identity={pending.identity}
                    identityFromUrl={pending.identity}
                    fireflyAccount={pending.fireflyAccount}
                />
            </div>
            <Loading className={className} />
        </ProfileContextProvider>
    );
});

/** Ends the pending platform switch once the new profile header has rendered. */
export function useClearProfileSwitch() {
    const clear = useProfileSwitchStore((state) => state.clear);
    useEffect(() => clear(), [clear]);
}

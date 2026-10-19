'use client';

import { useIsMedium } from '@dimensiondev/hooks/useMediaQuery';
import { useMounted } from '@dimensiondev/hooks/useMounted';
import type { FireflyIdentity } from '@dimensiondev/types/firefly';
import { EntityHoverCard } from '@dimensiondev/ui/EntityHoverCard';
import { TippyContext, useTippyContext } from '@dimensiondev/ui/TippyContext';
import type { TippyProps } from '@tippyjs/react';
import { memo, useState } from 'react';
import { flushSync } from 'react-dom';

import { ProfileCard } from '#/components/Profile/ProfileCard.js';
import type { Profile } from '#/providers/types/SocialMedia.js';

interface ProfileTippyProps extends TippyProps {
    className?: string;
    profile?: Profile;
    identity: FireflyIdentity;
}

export const ProfileTippy = memo<ProfileTippyProps>(function ProfileTippy({ identity, profile, children, ...rest }) {
    const isMedium = useIsMedium();
    const isMounted = useMounted();
    const [enabled, setEnabled] = useState(false);

    const insideTippy = useTippyContext();
    if (!isMounted || !isMedium || !children || insideTippy) return children;

    return (
        <TippyContext.Provider value>
            <EntityHoverCard
                maxWidth={350}
                {...rest}
                onOpen={() => {
                    // A warm hover shows on this same turn. Commit the card first so the popper is not empty.
                    flushSync(() => setEnabled(true));
                }}
                content={enabled ? <ProfileCard identity={identity} defaultProfile={profile} /> : null}
            >
                {children}
            </EntityHoverCard>
        </TippyContext.Provider>
    );
});

'use client';

import { memo, type ReactNode } from 'react';

import { DefaultRightSidebarContent } from '#/components/DefaultRightSidebarContent.js';
import { SignedOutLoginCard } from '#/components/ProfileRightSidebar/SignedOutLoginCard.js';
import { useIsLogin } from '#/hooks/useIsLogin.js';
import { useSignedInSlotState } from '#/hooks/useSignedInSlotState.js';

interface Props {
    /** The Relevant people card, rendered on the server below the sign-in card. */
    relevantPeople?: ReactNode;
}

const SignedOutProfileAside = memo(function SignedOutProfileAside({ relevantPeople }: Props) {
    return (
        <div className="mt-4 flex flex-col gap-4">
            <SignedOutLoginCard />
            {relevantPeople}
        </div>
    );
});

/**
 * The profile page aside: the default content for signed-in users, the sign-in and Relevant people
 * cards for visitors.
 * Until the session is known both are rendered and the session hint in globals.css keeps only one.
 */
export const ProfileRightSidebar = memo(function ProfileRightSidebar({ relevantPeople }: Props) {
    const state = useSignedInSlotState(useIsLogin());

    if (state === 'signed-in') return <DefaultRightSidebarContent />;
    if (state === 'signed-out') return <SignedOutProfileAside relevantPeople={relevantPeople} />;

    return (
        <>
            <div className="contents" data-session-only="">
                <DefaultRightSidebarContent />
            </div>
            <div className="contents" data-signed-out-only="">
                <SignedOutProfileAside relevantPeople={relevantPeople} />
            </div>
        </>
    );
});

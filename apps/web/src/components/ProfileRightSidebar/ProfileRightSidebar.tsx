'use client';

import { memo } from 'react';

import { DefaultRightSidebarContent } from '#/components/DefaultRightSidebarContent.js';
import { SignedOutLoginCard } from '#/components/ProfileRightSidebar/SignedOutLoginCard.js';
import { useIsLogin } from '#/hooks/useIsLogin.js';
import { useSignedInSlotState } from '#/hooks/useSignedInSlotState.js';

const SignedOutProfileAside = memo(function SignedOutProfileAside() {
    return (
        <div className="mt-4 flex flex-col gap-4">
            <SignedOutLoginCard />
        </div>
    );
});

/**
 * The profile page aside: the default content for signed-in users, the sign-in card for visitors.
 * Until the session is known both are rendered and the session hint in globals.css keeps only one.
 */
export const ProfileRightSidebar = memo(function ProfileRightSidebar() {
    const state = useSignedInSlotState(useIsLogin());

    if (state === 'signed-in') return <DefaultRightSidebarContent />;
    if (state === 'signed-out') return <SignedOutProfileAside />;

    return (
        <>
            <div className="contents" data-session-only="">
                <DefaultRightSidebarContent />
            </div>
            <div className="contents" data-signed-out-only="">
                <SignedOutProfileAside />
            </div>
        </>
    );
});

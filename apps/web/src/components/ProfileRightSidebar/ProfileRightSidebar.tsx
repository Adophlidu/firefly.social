'use client';

import { memo, type ReactNode } from 'react';

import { DefaultRightSidebarContent } from '#/components/DefaultRightSidebarContent.js';
import { SignedOutLoginCard } from '#/components/ProfileRightSidebar/SignedOutLoginCard.js';
import { useIsLogin } from '#/hooks/useIsLogin.js';
import { useSignedInSlotState } from '#/hooks/useSignedInSlotState.js';

interface Props {
    /** The Relevant people card, rendered on the server below the sign-in card. */
    relevantPeople?: ReactNode;
    /** Keep the default aside below the cards for visitors too. */
    withDefaultContent?: boolean;
    /** When false, everyone gets the default aside. Lets the default slot keep one tree across routes. */
    enabled?: boolean;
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
 * The aside of a page that pitches sign-in: the default content for signed-in users, the sign-in
 * card (plus Relevant people or the default content) for visitors.
 * Until the session is known both are rendered and the session hint in globals.css keeps only one.
 */
export const ProfileRightSidebar = memo(function ProfileRightSidebar({
    relevantPeople,
    withDefaultContent,
    enabled = true,
}: Props) {
    const state = useSignedInSlotState(useIsLogin());

    if (withDefaultContent) {
        // Everyone keeps the default aside at one spot in the tree, so it never remounts as the
        // session resolves; the card is placed above it with flex order instead.
        const showCard = enabled && state !== 'signed-in';
        return (
            <>
                <DefaultRightSidebarContent />
                {showCard ? (
                    <div className="contents" data-signed-out-only={state === 'pending' ? '' : undefined}>
                        {/* -mb-4 cancels the first:mt-4 the aside's first DOM child carries */}
                        <div className="-order-1 -mb-4 mt-4">
                            <SignedOutLoginCard />
                        </div>
                    </div>
                ) : null}
            </>
        );
    }

    if (!enabled || state === 'signed-in') return <DefaultRightSidebarContent />;

    const aside = <SignedOutProfileAside relevantPeople={relevantPeople} />;
    if (state === 'signed-out') return aside;

    return (
        <>
            <div className="contents" data-session-only="">
                <DefaultRightSidebarContent />
            </div>
            <div className="contents" data-signed-out-only="">
                {aside}
            </div>
        </>
    );
});

'use client';

import { memo, type ReactNode } from 'react';

import { AsideAdvertisement } from '#/components/AsideAdvertisement.js';
import { DefaultRightSidebarContent } from '#/components/DefaultRightSidebarContent.js';
import { SignedOutLoginCard } from '#/components/ProfileRightSidebar/SignedOutLoginCard.js';
import { useIsSignedIn } from '#/hooks/useIsSignedIn.js';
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
        <div className="flex flex-col gap-4">
            <AsideAdvertisement />
            <SignedOutLoginCard />
            {relevantPeople}
        </div>
    );
});

/**
 * The aside of a page that pitches sign-in: the default content for signed-in users, the ad then the
 * sign-in card (plus Relevant people or the rest of the default content) for visitors.
 * Until the session is known both are rendered and the session hint in globals.css keeps only one.
 */
export const ProfileRightSidebar = memo(function ProfileRightSidebar({
    relevantPeople,
    withDefaultContent,
    enabled = true,
}: Props) {
    const state = useSignedInSlotState(useIsSignedIn());

    if (withDefaultContent) {
        // Everyone keeps the default aside at one spot in the tree, so it never remounts as the
        // session resolves; the card slots in right below its ad.
        const showCard = enabled && state !== 'signed-in';
        return (
            <DefaultRightSidebarContent
                afterAd={
                    showCard ? (
                        <div data-signed-out-only={state === 'pending' ? '' : undefined}>
                            <SignedOutLoginCard />
                        </div>
                    ) : null
                }
            />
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

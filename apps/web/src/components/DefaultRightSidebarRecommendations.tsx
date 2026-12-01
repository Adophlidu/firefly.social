'use client';

import { useMediaQuery } from '@dimensiondev/hooks/useMediaQuery';
import { CalendarCardSkeleton } from '@dimensiondev/ui/CalendarCardSkeleton';
import { CardSkeleton } from '@dimensiondev/ui/CardSkeleton';
import { Section } from '@dimensiondev/ui/Section';
import { memo, type ReactNode } from 'react';

import { ActivationGuideCard } from '#/components/ActivationGuide/ActivationGuideCard.js';
import { AsideAdvertisement } from '#/components/AsideAdvertisement.js';
import { Calendar } from '#/components/Calendar/Calendar.js';
import { SignedInSlot } from '#/components/SignedInSlot.js';
import { SuggestedChannels } from '#/components/SuggestedChannels/SuggestedChannels.js';
import { SuggestedFollows } from '#/components/SuggestedFollows/SuggestedFollows.js';
import { WithinDiscover } from '#/components/WithinDiscover.js';
import { FEATURE_FLAGS } from '#/constants/featureFlags.js';
import { useIsLogin } from '#/hooks/useIsLogin.js';

/** Same heights as the `loading` skeletons of SuggestedFollows (247) and SuggestedChannels (160). */
const suggestionsSkeleton = (
    <>
        <CardSkeleton height={247} />
        <CardSkeleton height={160} />
    </>
);

interface Props {
    /** Rendered between the ad and the recommendations: the ad always comes first. */
    afterAd?: ReactNode;
}

export const DefaultRightSidebarRecommendations = memo(function DefaultRightSidebarRecommendations({ afterAd }: Props) {
    // Match the aside's 1024px breakpoint so visible tablet sidebars load their content too.
    // Keep the same skeleton structure until hydration to avoid shifting the layout.
    const isSidebarVisible = useMediaQuery('(min-width: 1024px)');
    const isLogin = useIsLogin();

    // Folding the breakpoint into the slot's own session flag keeps one source of truth for both:
    // the slot renders `pending` until the persisted profiles are ready whatever this says, so the
    // SSR markup is unchanged, and afterwards a narrow-screen visitor simply gets nothing — the aside
    // is `display: none` there, so there is no height left to reserve.
    const signedIn = isLogin && isSidebarVisible;

    return (
        <>
            <AsideAdvertisement />
            {afterAd}
            {/* The activation guide renders itself only for accounts this browser signed up (#11610). */}
            <ActivationGuideCard />
            <WithinDiscover
                otherwise={
                    <SignedInSlot signedIn={signedIn} placeholder={suggestionsSkeleton}>
                        <SuggestedFollows />
                        <SuggestedChannels />
                    </SignedInSlot>
                }
            >
                {FEATURE_FLAGS.calendar ? (
                    <SignedInSlot
                        signedIn={signedIn}
                        placeholder={
                            <Section title="Web3 Calendar">
                                <CalendarCardSkeleton />
                            </Section>
                        }
                    >
                        <Section title="Web3 Calendar">
                            <Calendar />
                        </Section>
                    </SignedInSlot>
                ) : null}
            </WithinDiscover>
        </>
    );
});

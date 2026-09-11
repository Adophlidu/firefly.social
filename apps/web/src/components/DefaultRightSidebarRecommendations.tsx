'use client';

import { useIsLarge } from '@dimensiondev/hooks/useMediaQuery';
import { AdvertisementSkeleton } from '@dimensiondev/ui/AdvertisementSkeleton';
import { CalendarCardSkeleton } from '@dimensiondev/ui/CalendarCardSkeleton';
import { CardSkeleton } from '@dimensiondev/ui/CardSkeleton';
import { Section } from '@dimensiondev/ui/Section';
import { memo } from 'react';

import { Calendar } from '#/components/Calendar/Calendar.js';
import { HomeAdvertisement } from '#/components/HomeAdvertisement.js';
import { SignedInSlot } from '#/components/SignedInSlot.js';
import { SuggestedChannels } from '#/components/SuggestedChannels/SuggestedChannels.js';
import { SuggestedFollows } from '#/components/SuggestedFollows/SuggestedFollows.js';
import { WithinDiscover } from '#/components/WithinDiscover.js';
import { useIsLogin } from '#/hooks/useIsLogin.js';

/** Same heights as the `loading` skeletons of SuggestedFollows (247) and SuggestedChannels (160). */
const suggestionsSkeleton = (
    <>
        <CardSkeleton height={247} />
        <CardSkeleton height={160} />
    </>
);

export const DefaultRightSidebarRecommendations = memo(function DefaultRightSidebarRecommendations() {
    // The aside is `hidden lg:flex`, so below the desktop breakpoint we keep the skeletons to avoid
    // fetching ads, suggestions and events nobody sees. The breakpoint must not change the structure
    // though: it is `false` until the client mounts, and a structural difference would shift the layout.
    const isDesktop = useIsLarge();
    const isLogin = useIsLogin();

    // Folding the breakpoint into the slot's own session flag keeps one source of truth for both:
    // the slot renders `pending` until the persisted profiles are ready whatever this says, so the
    // SSR markup is unchanged, and afterwards a non-desktop visitor simply gets nothing — the aside
    // is `display: none` there, so there is no height left to reserve.
    const signedIn = isLogin && isDesktop;

    return (
        <>
            <Section title="Advertisement" className="first:mt-4">
                {isDesktop ? <HomeAdvertisement /> : <AdvertisementSkeleton />}
            </Section>
            <WithinDiscover
                otherwise={
                    <SignedInSlot signedIn={signedIn} placeholder={suggestionsSkeleton}>
                        <SuggestedFollows />
                        <SuggestedChannels />
                    </SignedInSlot>
                }
            >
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
            </WithinDiscover>
        </>
    );
});

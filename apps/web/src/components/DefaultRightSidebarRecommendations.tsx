'use client';

import { useIsLarge } from '@dimensiondev/hooks/useMediaQuery';
import { AdvertisementSkeleton } from '@dimensiondev/ui/AdvertisementSkeleton';
import { CalendarCardSkeleton } from '@dimensiondev/ui/CalendarCardSkeleton';
import { CardSkeleton } from '@dimensiondev/ui/CardSkeleton';
import { Section } from '@dimensiondev/ui/Section';
import { memo } from 'react';

import { Calendar } from '#/components/Calendar/Calendar.js';
import { HomeAdvertisement } from '#/components/HomeAdvertisement.js';
import { SuggestedChannels } from '#/components/SuggestedChannels/SuggestedChannels.js';
import { SuggestedFollows } from '#/components/SuggestedFollows/SuggestedFollows.js';
import { WithinDiscover } from '#/components/WithinDiscover.js';
import { useIsLogin } from '#/hooks/useIsLogin.js';

export const DefaultRightSidebarRecommendations = memo(function DefaultRightSidebarRecommendations() {
    const isDesktop = useIsLarge();
    const isLogin = useIsLogin();
    if (!isDesktop)
        return (
            <>
                <Section title="Advertisement" className="first:mt-4">
                    <AdvertisementSkeleton />
                </Section>
                <WithinDiscover
                    otherwise={
                        isLogin ? (
                            <>
                                <CardSkeleton height={247} />
                                <CardSkeleton height={160} />
                            </>
                        ) : null
                    }
                >
                    {isLogin ? (
                        <Section title="Web3 Calendar">
                            <CalendarCardSkeleton />
                        </Section>
                    ) : null}
                </WithinDiscover>
            </>
        );

    return (
        <>
            <Section title="Advertisement" className="first:mt-4">
                <HomeAdvertisement />
            </Section>
            <WithinDiscover
                otherwise={
                    isLogin ? (
                        <>
                            <SuggestedFollows />
                            <SuggestedChannels />
                        </>
                    ) : null
                }
            >
                {isLogin ? (
                    <Section title="Web3 Calendar">
                        <Calendar />
                    </Section>
                ) : null}
            </WithinDiscover>
        </>
    );
});

'use client';

import { useMediaQuery } from '@dimensiondev/hooks/useMediaQuery';
import { AdvertisementSkeleton } from '@dimensiondev/ui/AdvertisementSkeleton';
import { Section } from '@dimensiondev/ui/Section';
import { memo } from 'react';

import { HomeAdvertisement } from '#/components/HomeAdvertisement.js';

/** The ad card that leads every aside, right below the search bar. */
export const AsideAdvertisement = memo(function AsideAdvertisement() {
    // Match the aside's 1024px breakpoint so hidden asides don't fetch ads.
    const isSidebarVisible = useMediaQuery('(min-width: 1024px)');
    return (
        <Section title="Advertisement">{isSidebarVisible ? <HomeAdvertisement /> : <AdvertisementSkeleton />}</Section>
    );
});

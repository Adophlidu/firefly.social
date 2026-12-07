import type { ReactNode } from 'react';

import { AsideAdvertisement } from '#/components/AsideAdvertisement.js';
import { SportRecommendationsSidebarLoader } from '#/components/Prediction/Sport/SportRecommendationsSidebarLoader.js';
import { ProfileRightSidebar } from '#/components/ProfileRightSidebar/ProfileRightSidebar.js';

// Keep the sidebar above `[id]` so switching between sibling events (e.g. series date pills)
// updates the active event id in place instead of unmounting and remounting the aside.
export default function PolymarketEventSidebarLayout({ children }: { children: ReactNode }) {
    return (
        <>
            <SportRecommendationsSidebarLoader
                advertisement={<AsideAdvertisement />}
                fallback={<ProfileRightSidebar withDefaultContent />}
            />
            {children}
        </>
    );
}

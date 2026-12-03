import { Section } from '@dimensiondev/ui/Section';
import type { ReactNode } from 'react';

import { Advertisement } from '#/components/Advertisement/index.js';
import { SportRecommendationsSidebarLoader } from '#/components/Prediction/Sport/SportRecommendationsSidebarLoader.js';
import { ProfileRightSidebar } from '#/components/ProfileRightSidebar/ProfileRightSidebar.js';

// Keep the sidebar above `[id]` so switching between sibling events (e.g. series date pills)
// updates the active event id in place instead of unmounting and remounting the aside.
export default function PolymarketEventSidebarLayout({ children }: { children: ReactNode }) {
    return (
        <>
            <SportRecommendationsSidebarLoader
                advertisement={
                    <Section title="Advertisement" className="mt-2.5">
                        <Advertisement />
                    </Section>
                }
                fallback={<ProfileRightSidebar withDefaultContent />}
            />
            {children}
        </>
    );
}

import type { LayoutProps } from '@dimensiondev/types';
import { RelevantPeopleCardSkeleton } from '@dimensiondev/ui/signed-out/RelevantPeopleCard';
import { Suspense } from 'react';

import { ProfileRelevantPeople } from '#/components/ProfileRightSidebar/ProfileRelevantPeople.js';
import { ProfileRightSidebar } from '#/components/ProfileRightSidebar/ProfileRightSidebar.js';

type Props = LayoutProps<{ source: string; id: string }>;

// Shared by the profile page and its category tabs so the aside persists across tab switches.
// The relation pages (/relation/[category]) have no match here; they have their own page under (relation).
export default function Layout({ children, params }: Props) {
    return (
        <>
            {children}
            <ProfileRightSidebar
                relevantPeople={
                    <Suspense fallback={<RelevantPeopleCardSkeleton />}>
                        <ProfileRelevantPeople params={params} />
                    </Suspense>
                }
            />
        </>
    );
}

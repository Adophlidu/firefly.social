import type { LayoutProps } from '@dimensiondev/types';
import { RelevantPeopleCardSkeleton } from '@dimensiondev/ui/signed-out/RelevantPeopleCard';
import { Suspense } from 'react';

import { ProfileRelevantPeople } from '#/components/ProfileRightSidebar/ProfileRelevantPeople.js';
import { ProfileRightSidebar } from '#/components/ProfileRightSidebar/ProfileRightSidebar.js';

type Props = LayoutProps<{ source: string; id: string }>;

// Shared across relation tabs (Followers / Following / Mutuals) so the aside persists on tab switches.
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

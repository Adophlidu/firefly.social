import { RelevantPeopleCardSkeleton } from '@dimensiondev/ui/signed-out/RelevantPeopleCard';
import { Suspense } from 'react';

import { ProfileRelevantPeople } from '#/components/ProfileRightSidebar/ProfileRelevantPeople.js';
import { ProfileRightSidebar } from '#/components/ProfileRightSidebar/ProfileRightSidebar.js';

interface Props {
    params: Promise<{ source: string; id: string; category: string }>;
}

// The followers/following lists of a profile get the same visitor aside as the profile itself.
export default function Page({ params }: Props) {
    return (
        <ProfileRightSidebar
            relevantPeople={
                <Suspense fallback={<RelevantPeopleCardSkeleton />}>
                    <ProfileRelevantPeople params={params} />
                </Suspense>
            }
        />
    );
}

import type { LayoutProps } from '@dimensiondev/types';
import { RelevantPeopleCardSkeleton } from '@dimensiondev/ui/signed-out/RelevantPeopleCard';
import { Suspense } from 'react';

import { PostRelevantPeople } from '#/components/PostRightSidebar/PostRelevantPeople.js';
import { ProfileRightSidebar } from '#/components/ProfileRightSidebar/ProfileRightSidebar.js';

type Props = LayoutProps<{ source: string; id: string }>;

// Shared by the post, its engagement tabs and the photo viewer so the aside persists.
export default function Layout({ children, params }: Props) {
    return (
        <>
            {children}
            <ProfileRightSidebar
                relevantPeople={
                    <Suspense fallback={<RelevantPeopleCardSkeleton />}>
                        <PostRelevantPeople params={params} />
                    </Suspense>
                }
            />
        </>
    );
}

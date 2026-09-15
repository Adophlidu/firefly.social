'use client';

import { DefaultRightSidebarContent } from '#/components/DefaultRightSidebarContent.js';
import { AsideTokensSkeleton as SideTokensSkeleton } from '#/components/Token/AsideTokensSkeleton.js';
import { dynamic } from '#/esm/dynamic.js';
import { useIsLogin } from '#/hooks/useIsLogin.js';
import { useSignedInSlotState } from '#/hooks/useSignedInSlotState.js';

const BookmarkedTokens = dynamic(() => import('#/components/Token/BookmarkedTokens.js'), {
    ssr: false,
    loading: () => <SideTokensSkeleton loginRequired />,
});
const AsideTrendingTokens = dynamic(() => import('#/components/Token/AsideTrendingTokens.js'), {
    ssr: false,
    loading: () => <SideTokensSkeleton />,
});

export default function Page() {
    const isLogin = useIsLogin();
    const sessionState = useSignedInSlotState(isLogin);

    if (sessionState === 'signed-out') return <DefaultRightSidebarContent />;

    if (sessionState === 'pending') {
        return (
            <div className="mt-[26px] flex flex-col gap-6" data-session-only="">
                <SideTokensSkeleton loginRequired />
                <SideTokensSkeleton />
            </div>
        );
    }

    return (
        <div className="mt-[26px] flex flex-col gap-6">
            <BookmarkedTokens />
            <AsideTrendingTokens />
        </div>
    );
}

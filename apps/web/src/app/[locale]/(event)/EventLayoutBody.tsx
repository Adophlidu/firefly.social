'use client';

import { Agent, PageRoute } from '@dimensiondev/enums';
import { stripLocalePathname } from '@dimensiondev/utils/stripLocalePathname';
import { usePathname } from 'next/navigation.js';
import type { ReactNode } from 'react';

import { useAgent } from '#/components/AgentProvider.js';
import { IfPathname } from '#/components/IfPathname.js';
import { LinkCloud } from '#/components/LinkCloud.js';
import { NavigatorBar } from '#/components/NavigatorBar/index.js';
import { SignedOutLoginCard } from '#/components/ProfileRightSidebar/SignedOutLoginCard.js';
import { AsideSearchBar, HeaderSearchBar } from '#/components/Search/SearchBar.js';
import { SignedOutGetAppCard } from '#/components/SignedOutPromo/SignedOutGetAppCard.js';
import { SuggestedChannels } from '#/components/SuggestedChannels/SuggestedChannels.js';
import { SuggestedFollows } from '#/components/SuggestedFollows/SuggestedFollows.js';
import { resolveSignedOutPromo } from '#/helpers/resolveSignedOutPromo.js';
import { useIsLogin } from '#/hooks/useIsLogin.js';
import { useIsSignedIn } from '#/hooks/useIsSignedIn.js';
import { useSignedInSlotState } from '#/hooks/useSignedInSlotState.js';

export function EventLayoutBody({ children }: { children: ReactNode }) {
    const agent = useAgent();
    const isLogin = useIsLogin();
    const session = useSignedInSlotState(useIsSignedIn());
    const promo = resolveSignedOutPromo(stripLocalePathname(usePathname()));
    const showLoginCard = !!promo?.loginCard && session !== 'signed-in';

    if (agent === Agent.FireflyApp) {
        return <>{children}</>;
    }

    // The app shell drops its navigation sidebar for this agent too (resolveAppShellMode).
    if (agent === Agent.FarcasterFrame) {
        return null;
    }

    return (
        <>
            <main className="flex min-h-svh w-full flex-[1_1_100%] flex-col md:border-r md:border-line min-[1024px]:max-lg:max-w-[calc(100%-288px)] lg:w-[599px] lg:max-w-[calc(100%-384px)]">
                <div className="sticky top-0 z-40 bg-primaryBottom">
                    <HeaderSearchBar />
                    <IfPathname isOneOf={[PageRoute.Events]}>
                        <NavigatorBar />
                    </IfPathname>
                </div>
                {children}
            </main>
            <aside className="sticky top-0 z-1 hidden h-screen w-72 shrink-0 flex-col gap-4 px-4 min-[1024px]:flex lg:w-96">
                <div className="no-scrollbar flex flex-1 flex-col gap-4 overflow-auto">
                    <AsideSearchBar />
                    {showLoginCard ? (
                        <div data-signed-out-only={session === 'pending' ? '' : undefined}>
                            <SignedOutLoginCard />
                        </div>
                    ) : null}
                    {isLogin ? (
                        <>
                            <SuggestedFollows />
                            <SuggestedChannels />
                        </>
                    ) : null}
                    <LinkCloud />
                </div>
            </aside>
            {promo ? <SignedOutGetAppCard /> : null}
        </>
    );
}

'use client';

import { Agent, PageRoute } from '@dimensiondev/enums';
import type { ReactNode } from 'react';

import { useAgent } from '#/components/AgentProvider.js';
import { IfPathname } from '#/components/IfPathname.js';
import { LinkCloud } from '#/components/LinkCloud.js';
import { NavigatorBar } from '#/components/NavigatorBar/index.js';
import { AsideSearchBar, HeaderSearchBar } from '#/components/Search/SearchBar.js';
import { SideBar } from '#/components/SideBar/index.js';
import { SuggestedChannels } from '#/components/SuggestedChannels/SuggestedChannels.js';
import { SuggestedFollows } from '#/components/SuggestedFollows/SuggestedFollows.js';
import { useIsLogin } from '#/hooks/useIsLogin.js';

export function EventLayoutBody({ children }: { children: ReactNode }) {
    const agent = useAgent();
    const isLogin = useIsLogin();

    if (agent === Agent.FireflyApp) {
        return <>{children}</>;
    }

    if (agent === Agent.FarcasterFrame) {
        return null;
    }

    return (
        <>
            <SideBar />
            <main className="flex min-h-svh w-full flex-[1_1_100%] flex-col md:border-r md:border-line md:pl-[235px] min-[1024px]:max-lg:max-w-[calc(100%-288px)] lg:w-[888px] lg:max-w-[calc(100%-384px)] lg:pl-[289px]">
                <div className="sticky top-0 z-40 bg-primaryBottom">
                    <HeaderSearchBar />
                    <IfPathname isOneOf={[PageRoute.Events]}>
                        <NavigatorBar />
                    </IfPathname>
                </div>
                {children}
            </main>
            <aside className="sticky top-0 z-1 hidden h-full w-72 shrink-0 flex-col gap-4 px-4 min-[1024px]:flex lg:w-96">
                <div className="no-scrollbar flex flex-1 flex-col gap-4 overflow-auto">
                    <AsideSearchBar />
                    {isLogin ? (
                        <>
                            <SuggestedFollows />
                            <SuggestedChannels />
                        </>
                    ) : null}
                    <LinkCloud />
                </div>
            </aside>
        </>
    );
}

import { classNames } from '@dimensiondev/utils/classNames';
import { type ReactNode, Suspense } from 'react';

import { ComposeWatcher } from '#/components/Compose/ComposeWatcher.js';
import { ComposeButton } from '#/components/ComposeButton/index.js';
import { DefaultRightSidebarContent } from '#/components/DefaultRightSidebarContent.js';
import { ExploreSubnav } from '#/components/Explores/ExploreSubnav.js';
import { IfPathname } from '#/components/IfPathname.js';
import { LinkCloud } from '#/components/LinkCloud.js';
import { NavigatorBar } from '#/components/NavigatorBar/index.js';
import { AsideSearchBar, HeaderSearchBar } from '#/components/Search/SearchBar.js';
import { SearchPredictionFilterSidebar } from '#/components/Search/SearchPredictionFilterSidebar.js';
import { SubnavSkeleton } from '#/components/SubnavSkeleton.js';
import { TwitterDeveloperAccountBanner } from '#/components/TwitterDeveloperAccountBanner.js';

// Left offset that clears the fixed navigation sidebar; shared by every main content column.
const SIDEBAR_OFFSET = 'md:pl-[235px] lg:pl-[289px]';

// This shell resolves pathname-dependent navigation above every normal page.
// Unknown dynamic params need to block instead of falling back to a Suspense
// boundary around the whole application, which would hide RSC feed content.
// Keep this scoped here so the separate Event layout retains its static shell.
export const instant = false;

const parallelSidebarPatterns: Array<`/${string}`> = [
    '/following/trades',
    '/polymarket/event/:id',
    '/token/:symbol',
    '/token/cex/:coin',
    '/token/dex/:chain/:address',
];
interface Props {
    children: ReactNode;
    modal: ReactNode;
    sidebar: ReactNode;
    subnav: ReactNode;
}

export default async function Layout({ children, modal, sidebar, subnav }: Props) {
    return (
        <>
            <IfPathname isOneOf={['/perpetuals']}>
                <main className="w-full md:pl-[93px] lg:pl-[117px]">{children}</main>
                {modal}
            </IfPathname>
            <IfPathname isOneOf={['/messages', '/chat']}>
                <main className={classNames('w-full', SIDEBAR_OFFSET)}>{children}</main>
                {modal}
            </IfPathname>
            <IfPathname isNotOneOf={['/messages', '/chat', '/perpetuals']}>
                <main
                    className={classNames(
                        'flex min-h-svh w-full flex-[1_1_100%] flex-col md:border-r md:border-line min-[1024px]:max-lg:max-w-[calc(100%-288px)] lg:w-[888px] lg:max-w-[calc(100%-384px)]',
                        SIDEBAR_OFFSET,
                    )}
                >
                    <div className="sticky top-0 z-40 bg-primaryBottom">
                        <div className="px-4 pt-4 min-[1024px]:hidden">
                            <TwitterDeveloperAccountBanner />
                        </div>

                        <IfPathname
                            isNotOneOf={[
                                {
                                    r: '^/post/[^/]+$',
                                    flags: 'i',
                                },
                                {
                                    r: '^/post/[^/]+/\\w+$',
                                    flags: 'i',
                                },
                                {
                                    r: '^/article/[^/]+$',
                                    flags: 'i',
                                },
                                '/profile',
                                '/community',
                                '/polymarket/event',
                                '/opinion/event',
                                '/token',
                                '/auth',
                                '/wallet',
                            ]}
                        >
                            <NavigatorBar />
                        </IfPathname>

                        <IfPathname isOneOf={['/search', '/explore']}>
                            <HeaderSearchBar />
                            <IfPathname isOneOf={['/search']}>
                                <Suspense fallback={<SubnavSkeleton />}>{subnav}</Suspense>
                            </IfPathname>
                            <IfPathname isOneOf={['/explore']}>
                                <Suspense fallback={<SubnavSkeleton />}>
                                    <ExploreSubnav />
                                </Suspense>
                            </IfPathname>
                        </IfPathname>
                    </div>
                    {children}
                    {modal}
                </main>
                <aside className="sticky top-0 z-1 hidden h-screen w-72 shrink-0 flex-col px-4 min-[1024px]:flex lg:w-96">
                    <AsideSearchBar />

                    <div className="no-scrollbar flex flex-1 flex-col gap-4 overflow-auto">
                        <TwitterDeveloperAccountBanner className="first:mt-4" />

                        <IfPathname
                            isOneOf={parallelSidebarPatterns}
                            otherwise={
                                <IfPathname
                                    exact
                                    isOneOf={['/search/prediction']}
                                    otherwise={<DefaultRightSidebarContent />}
                                >
                                    {/* nuqs reads searchParams here. Keep its URL boundary local so
                                        it cannot hide the page and both navigation sidebars. */}
                                    <Suspense fallback={null}>
                                        <SearchPredictionFilterSidebar />
                                    </Suspense>
                                </IfPathname>
                            }
                        >
                            {sidebar}
                        </IfPathname>
                        <LinkCloud />
                    </div>
                </aside>
            </IfPathname>
            <IfPathname isNotOneOf={['/token', '/messages', '/chat', '/perpetuals']}>
                <ComposeButton />
            </IfPathname>
            <Suspense fallback={null}>
                <ComposeWatcher />
            </Suspense>
        </>
    );
}

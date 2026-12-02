import { type ReactNode, Suspense } from 'react';

import { AddEmailReminderBanner } from '#/components/AddEmailReminderBanner.js';
import { ComposeWatcher } from '#/components/Compose/ComposeWatcher.js';
import { LinkCloud } from '#/components/LinkCloud.js';
import { AsideSearchBar } from '#/components/Search/SearchBar.js';
import { SignedOutGetAppCard } from '#/components/SignedOutPromo/SignedOutGetAppCard.js';
import { SignedOutPromos } from '#/components/SignedOutPromo/SignedOutPromos.js';
import { TwitterDeveloperAccountBanner } from '#/components/TwitterDeveloperAccountBanner.js';
import { ContentSegmentsProvider } from '#/contexts/ContentSegmentsContext.js';

// The three-column layout: content column and right aside next to the app
// shell's navigation sidebar. The route groups inside decide the content
// header: (tabs) renders the navigator, (search) and (explore) add the search
// bar and a subnav, (detail) and (token) render none. Messages, chat and
// perpetuals use the (wide) and (perps) columns instead.
//
// Unknown dynamic params need to block instead of falling back to a Suspense
// boundary around the whole application, which would hide RSC feed content.
// Keep this scoped here so the separate Event layout retains its static shell.
export const instant = false;

interface Props {
    children: ReactNode;
    modal: ReactNode;
    sidebar: ReactNode;
}

export default async function Layout({ children, modal, sidebar }: Props) {
    return (
        <>
            {/* The aside's slot pages cannot see the content column's segments on their own. */}
            <ContentSegmentsProvider>
                <main className="flex min-h-svh w-full flex-[1_1_100%] flex-col md:border-r md:border-line min-[1024px]:max-lg:max-w-[calc(100%-288px)] lg:w-[599px] lg:max-w-[calc(100%-384px)]">
                    <SignedOutPromos />
                    {/* `empty:hidden`: no dead padding when the banner decides not to show */}
                    <div className="px-4 pt-4 empty:hidden">
                        <AddEmailReminderBanner />
                    </div>
                    {children}
                    {modal}
                </main>
                <aside className="sticky top-0 z-1 hidden h-screen w-72 shrink-0 flex-col px-4 min-[1024px]:flex lg:w-96">
                    <AsideSearchBar />

                    {/* Top spacing lives here, not on a `first:` child: hidden <Activity> routes stay in the DOM and steal :first-child. */}
                    <div className="no-scrollbar flex flex-1 flex-col gap-4 overflow-auto pt-4">
                        <TwitterDeveloperAccountBanner />

                        {/* @sidebar: its layout renders the default aside, its (override) group the route-specific ones. */}
                        {sidebar}
                        <LinkCloud />
                        <SignedOutGetAppCard />
                    </div>
                </aside>
            </ContentSegmentsProvider>
            <Suspense fallback={null}>
                <ComposeWatcher />
            </Suspense>
        </>
    );
}

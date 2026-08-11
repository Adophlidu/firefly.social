import '#/app/globals.css';

import { classNames } from '@dimensiondev/utils';
import type { Metadata } from 'next';
import type { ReactNode } from 'react';

import { Header } from '#/components/catalog/Header.js';
import { Sidebar } from '#/components/catalog/Sidebar.js';
import { LinguiProvider } from '#/components/LinguiProvider.js';
import { inter } from '#/fonts/inter.js';

export const metadata: Metadata = {
    title: 'Firefly UI',
    description: 'Component catalog for the Firefly design system.',
    icons: [{ rel: 'icon', url: '/favicon.ico' }],
};

export default function RootLayout({ children }: { children: ReactNode }) {
    return (
        <html lang="en" suppressHydrationWarning>
            <head>
                {/* Same theme cookie as apps/web (firefly_root_class), so this catalog matches
                    the visitor's site-wide preference when served at firefly.social/ui. */}
                {/* eslint-disable react/no-danger */}
                <script
                    dangerouslySetInnerHTML={{
                        __html: `(function(){var c=document.cookie.match(/(?:^|;\\s*)firefly_root_class=([^;]*)/);var t=c?decodeURIComponent(c[1]):'light';if(t==='dark'){document.documentElement.classList.add('dark')}else{document.documentElement.classList.add('light')}})();`,
                    }}
                />
                {/* eslint-enable react/no-danger */}
            </head>
            <body className={classNames(inter.variable, 'flex min-h-screen flex-col font-inter')}>
                <LinguiProvider>
                    <div className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col">
                        <Header />
                        <div className="flex flex-1">
                            <Sidebar className="hidden w-64 shrink-0 overflow-y-auto border-r border-line px-6 py-8 md:block" />
                            <div className="min-w-0 flex-1">{children}</div>
                        </div>
                    </div>
                </LinguiProvider>
            </body>
        </html>
    );
}

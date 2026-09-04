import '#/app/globals.css';

import { classNames } from '@dimensiondev/utils/classNames';
import type { Metadata } from 'next';
import type { ReactNode } from 'react';

import { getCatalogNav } from '#/catalog/registry.js';
import { Header } from '#/components/chrome/Header.js';
import { LinguiProvider } from '#/components/chrome/LinguiProvider.js';
import { Sidebar } from '#/components/chrome/Sidebar.js';
import { inter } from '#/fonts/inter.js';

export const metadata: Metadata = {
    title: 'Firefly UI',
    description: 'Component catalog for the Firefly design system.',
    icons: [{ rel: 'icon', url: '/favicon.ico' }],
};

export default function RootLayout({ children }: { children: ReactNode }) {
    const catalogNav = getCatalogNav();

    return (
        <html lang="en" suppressHydrationWarning>
            <head>
                {/* Same theme cookie as apps/web (firefly_root_class), so this catalog matches
                    the visitor's site-wide preference when served at firefly.social/ui.
                    firefly_catalog_viewport is catalog-only (mobile preview frames). */}
                {/* eslint-disable react/no-danger */}
                <script
                    dangerouslySetInnerHTML={{
                        __html: `(function(){var c=document.cookie.match(/(?:^|;\\s*)firefly_root_class=([^;]*)/);var t=c?decodeURIComponent(c[1]):'light';document.documentElement.classList.add(t==='dark'?'dark':'light');var v=document.cookie.match(/(?:^|;\\s*)firefly_catalog_viewport=([^;]*)/);if(v&&decodeURIComponent(v[1])==='mobile'){document.documentElement.classList.add('preview-mobile')}})();`,
                    }}
                />
                {/* eslint-enable react/no-danger */}
            </head>
            <body className={classNames(inter.variable, 'flex h-dvh flex-col overflow-hidden font-inter')}>
                <LinguiProvider>
                    <div className="mx-auto flex size-full max-w-[1440px] flex-col">
                        <div className="shrink-0">
                            <Header catalogNav={catalogNav} />
                        </div>
                        <div className="flex min-h-0 flex-1">
                            <Sidebar
                                catalogNav={catalogNav}
                                autoFocus
                                className="hidden w-64 shrink-0 border-r border-secondaryLine md:flex"
                            />
                            <div className="min-h-0 min-w-0 flex-1 overflow-y-auto">{children}</div>
                        </div>
                    </div>
                </LinguiProvider>
            </body>
        </html>
    );
}

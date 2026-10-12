import '#/app/globals.css';

import { SiteCookies } from '@dimensiondev/enums';
import { LangSetter } from '@dimensiondev/ui/LangSetter';
import { normalizeLocale } from '@dimensiondev/utils/readCookie';
import { EMBEDDED_THEME_INIT_SCRIPT, normalizeRootClass } from '@dimensiondev/utils/resolveIsDarkMode';
import type { Metadata } from 'next';
import { cookies } from 'next/headers.js';
import type { ReactNode } from 'react';

import { LinguiClientProvider } from '#/components/LinguiClientProvider.js';
import { ThemeSync } from '#/components/ThemeSync.js';
import { inter } from '#/fonts/inter.js';
import { setupAndActiveI18n } from '#/i18n/server.js';

export const metadata: Metadata = {
    title: 'Firefly Chat',
};

export default async function RootLayout({ children }: { children: ReactNode }) {
    const cookieStore = await cookies();
    // Same-origin cookies apps/web writes, readable here through the
    // /chat-iframe reverse proxy. Locale matches the language switcher;
    // FireflyRootClass is the host theme cookie wallet's useIsDarkMode reads.
    const localeCookie = normalizeLocale(cookieStore.get(SiteCookies.Locale)?.value) ?? 'en';
    const themeClass = normalizeRootClass(cookieStore.get(SiteCookies.FireflyRootClass)?.value);
    setupAndActiveI18n(localeCookie);

    return (
        <html lang={localeCookie} className={themeClass} suppressHydrationWarning>
            <head>
                {/* eslint-disable-next-line react/no-danger -- must run synchronously before first paint */}
                <script dangerouslySetInnerHTML={{ __html: EMBEDDED_THEME_INIT_SCRIPT }} />
            </head>
            <body className={inter.variable}>
                <ThemeSync />
                <LinguiClientProvider locale={localeCookie}>
                    {/* Client cookie can differ from the SSR-resolved locale above only in the
                        cross-origin-dev edge case; LangSetter keeps <html lang> in sync either way. */}
                    <LangSetter locale={localeCookie} />
                    {children}
                </LinguiClientProvider>
            </body>
        </html>
    );
}

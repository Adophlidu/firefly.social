import '#/app/globals.css';

import { SiteCookies } from '@dimensiondev/enums';
import { LangSetter } from '@dimensiondev/ui/LangSetter';
import { SnackbarProvider } from '@dimensiondev/ui/Snackbar';
import { normalizeLocale } from '@dimensiondev/utils/readCookie';
import { EMBEDDED_THEME_INIT_SCRIPT, normalizeRootClass } from '@dimensiondev/utils/resolveIsDarkMode';
import type { Metadata } from 'next';
import { cookies } from 'next/headers.js';
import type { ReactNode } from 'react';

import { ChatAppearanceSync } from '#/components/ChatAppearanceSync.js';
import { ImagePreviewProvider } from '#/components/ImagePreviewProvider.js';
import { LinguiClientProvider } from '#/components/LinguiClientProvider.js';
import { ThemeSync } from '#/components/ThemeSync.js';
import { inter } from '#/fonts/inter.js';
import { setupAndActiveI18n } from '#/i18n/server.js';
import { CHAT_APPEARANCE_INIT_SCRIPT } from '#/lib/chatAppearance.js';

// Tells the /chat host its spinner can go as soon as the SSR'd shell is parsed;
// the iframe `load` event waits for every JS chunk and font. See apps/web's ChatEmbed.tsx.
const HOST_PAINTED_SCRIPT = `try{if(window.self!==window.top)window.parent.postMessage({source:'firefly-chat',type:'painted'},window.location.origin)}catch(e){}`;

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
                {/* eslint-disable-next-line react/no-danger -- appearance is in localStorage, which the server cannot read */}
                <script dangerouslySetInnerHTML={{ __html: CHAT_APPEARANCE_INIT_SCRIPT }} />
            </head>
            <body className={inter.variable}>
                <ThemeSync />
                <ChatAppearanceSync />
                <LinguiClientProvider locale={localeCookie}>
                    {/* Client cookie can differ from the SSR-resolved locale above only in the
                        cross-origin-dev edge case; LangSetter keeps <html lang> in sync either way. */}
                    <LangSetter locale={localeCookie} />
                    <SnackbarProvider
                        maxSnack={3}
                        anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
                        autoHideDuration={4000}
                        classes={{}}
                        // Only the standalone /chat load renders here; embedded, snackbars go to
                        // the host (see hooks/useEnqueueSnackbar.tsx). Top-right of the page, and
                        // clicks pass through the container itself.
                        containerClassName="pointer-events-none !z-toast [&>*]:pointer-events-auto"
                    >
                        <ImagePreviewProvider>{children}</ImagePreviewProvider>
                    </SnackbarProvider>
                </LinguiClientProvider>
                {/* eslint-disable-next-line react/no-danger -- must run during parse, before the JS bundles load */}
                <script dangerouslySetInnerHTML={{ __html: HOST_PAINTED_SCRIPT }} />
            </body>
        </html>
    );
}

import '#/app/globals.css';

import { SiteCookies } from '@dimensiondev/enums';
import { LangSetter } from '@dimensiondev/ui/LangSetter';
import type { Metadata } from 'next';
import { cookies } from 'next/headers.js';
import type { ReactNode } from 'react';

import { LinguiClientProvider } from '#/components/LinguiClientProvider.js';
import { setupAndActiveI18n } from '#/i18n/server.js';

export const metadata: Metadata = {
    title: 'Firefly Chat',
};

// Same cookie apps/web writes (firefly_root_class) so the theme matches instantly
// when this app is reached same-origin, before first paint. A raw blocking
// <script> (not next/script, even with strategy="beforeInteractive") is what
// guarantees this runs before the browser's first paint — matching apps/web's
// own root layout, which uses the exact same pattern for the exact same reason.
// globals.css also carries a zero-JS `prefers-color-scheme` fallback for the
// (vanishingly small) window before this script executes.
const THEME_INIT_SCRIPT = `(function(){
    var match = document.cookie.match(/(?:^|;\\s*)firefly_root_class=([^;]*)/);
    var fromCookie = match ? decodeURIComponent(match[1]) : null;
    var theme = fromCookie || (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    document.documentElement.classList.add(theme === 'dark' ? 'dark' : 'light');
    if (window.self !== window.top) document.documentElement.classList.add('embedded');
})();`;

export default async function RootLayout({ children }: { children: ReactNode }) {
    // Same-origin cookie as apps/web's language switcher writes (SiteCookies.Locale) —
    // directly readable here through the /chat-iframe reverse proxy, same precedent as
    // the theme script below reading `firefly_root_class`. Falls back to 'en' when the
    // cookie is absent (standalone load, or cross-origin local dev where the cookie
    // can't reach this app — matches every other same-origin-only bridge feature).
    const localeCookie = (await cookies()).get(SiteCookies.Locale)?.value ?? 'en';
    setupAndActiveI18n(localeCookie);

    return (
        <html lang={localeCookie} suppressHydrationWarning>
            <head>
                {/* eslint-disable-next-line react/no-danger -- must run synchronously before first paint */}
                <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
            </head>
            <body>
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

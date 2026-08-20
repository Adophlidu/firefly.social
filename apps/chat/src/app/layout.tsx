import '#/app/globals.css';

import type { Metadata } from 'next';
import type { ReactNode } from 'react';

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

export default function RootLayout({ children }: { children: ReactNode }) {
    return (
        <html lang="en" suppressHydrationWarning>
            <head>
                {/* eslint-disable-next-line react/no-danger -- must run synchronously before first paint */}
                <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
            </head>
            <body>{children}</body>
        </html>
    );
}

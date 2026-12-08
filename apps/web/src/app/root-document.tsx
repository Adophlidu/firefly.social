import '#/app/globals.css';

import { IS_PRODUCTION } from '@dimensiondev/constants';
import { STATUS } from '@dimensiondev/enums';
import { envs } from '@dimensiondev/envs/web';
import { cn } from '@dimensiondev/utils/cn';
import { FESTIVE_SKIN_INIT_SCRIPT } from '@dimensiondev/utils/festiveSkin';
import { THEME_COLOR_LIGHT, WEB_THEME_INIT_SCRIPT } from '@dimensiondev/utils/resolveIsDarkMode';
import { Analytics } from '@vercel/analytics/next';
import type { ReactNode } from 'react';

import { ErrorBoundary } from '#/components/ErrorBoundary/index.js';
import { TelemetryGoogleAnalytics } from '#/components/TelemetryGoogleAnalytics.js';
import { Script } from '#/esm/Script.js';
import { inter } from '#/fonts/inter.js';
import { AGENT_INIT_SCRIPT } from '#/helpers/agentInitScript.js';
import { ASIDE_HIDDEN_HINT_INIT_SCRIPT } from '#/helpers/asideHiddenHint.js';
import { HOME_SESSION_HINT_INIT_SCRIPT } from '#/helpers/homeSessionHint.js';

/**
 * The `<html>` document shared by the `[locale]` root layout and `global-not-found.tsx`.
 * It lives below `[locale]` so the server-rendered `<html>` carries `lang` (WCAG 3.1.1).
 */
export function RootDocument({ lang, children }: { lang: string; children: ReactNode }) {
    return (
        <html lang={lang} suppressHydrationWarning>
            <head>
                {/* Keep the browser default for Google One Tap origin validation, cross-origin
                    embeds, and outbound link attribution. X's video.twimg.com rejects cross-origin
                    Referers with 403, so HlsPlayer strips Referer per request for that host. */}
                <meta name="referrer" content="strict-origin-when-cross-origin" />
                <meta name="theme-color" content={THEME_COLOR_LIGHT} />
                <meta name="googlebot" content="notranslate" />
                {IS_PRODUCTION ? null : <meta name="robots" content="noindex, nofollow" />}
                {/* Inline theme script — executes synchronously during HTML parsing, before any paint.
                    Resolves the theme from the same sources as the hydrated app (persisted themeMode,
                    the firefly_root_class cookie, and prefers-color-scheme) so the first paint matches
                    post-hydration and never flashes light before switching to dark.
                    Update the CSP hash in apps/web/src/proxy/handlers/cspHandler.ts if you edit the script. */}
                {/* eslint-disable react/no-danger */}
                <script dangerouslySetInnerHTML={{ __html: WEB_THEME_INIT_SCRIPT }} />
                {/* Pre-paint: when ?agent=firefly_app, hide the agent-gated sidebar and seed GA's
                    agent dimension before first paint. SSR can't read ?agent without forcing every
                    ISR route to dynamic. Matching CSS in globals.css; AgentProvider confirms after
                    hydration. Update cspHandler.ts script-src if you edit AGENT_INIT_SCRIPT. */}
                <script dangerouslySetInnerHTML={{ __html: AGENT_INIT_SCRIPT }} />
                {/* Pre-paint: mirror the firefly_session_hint cookie onto <html data-session="1">
                    so the signed-in placeholders in the shell are already visible on the first
                    paint. The session itself lives in localStorage, which only the client can
                    read, so this stays client-side; the hint is advisory and the hydrated stores
                    remain the source of truth. The matching CSS lives in globals.css.
                    Update cspHandler.ts script-src if you edit this. */}
                <script dangerouslySetInnerHTML={{ __html: HOME_SESSION_HINT_INIT_SCRIPT }} />
                {/* Pre-paint: in the band below the aside's 1024px breakpoint (iPad portrait,
                    narrow windows), mark <html data-aside-hidden> so the CSS in globals.css holds
                    the shell's expanded sidebar in its compact shape until hydration makes the
                    same fold in AppShell. The viewport is only known on the client, so this stays
                    client-side; AppShell remains the source of truth.
                    Update cspHandler.ts script-src if you edit this. */}
                <script dangerouslySetInnerHTML={{ __html: ASIDE_HIDDEN_HINT_INIT_SCRIPT }} />
                {/* Pre-paint: in the Christmas season (or with the QA preview key) and unless the
                    visitor opted out, mark <html data-skin="xmas"> so the skin's tokens and chrome
                    are there on the first paint instead of popping in after hydration. The season
                    follows the visitor's local calendar and the choice lives in localStorage, so
                    this stays client-side; FestiveSkinSync keeps the attribute current afterwards.
                    The hash lives next to the script (FESTIVE_SKIN_INIT_SCRIPT_CSP_HASH) and is
                    allowed in cspHandler.ts; a test recomputes it from the source string. */}
                <script dangerouslySetInnerHTML={{ __html: FESTIVE_SKIN_INIT_SCRIPT }} />
                {/* eslint-enable react/no-danger */}
                <Script src="/js/polyfills/base.js" strategy="beforeInteractive" />
                {/* Same GA4 property Firebase Analytics reports to; set per Vercel environment. */}
                {envs.external.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID &&
                (IS_PRODUCTION || envs.external.NEXT_PUBLIC_TELEMETRY === STATUS.Enabled) ? (
                    <TelemetryGoogleAnalytics gaId={envs.external.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID} />
                ) : null}
            </head>
            <body className={cn(inter.variable, 'notranslate font-inter')}>
                <ErrorBoundary>{children}</ErrorBoundary>
                {IS_PRODUCTION || envs.external.NEXT_PUBLIC_TELEMETRY === STATUS.Enabled ? <Analytics /> : null}
            </body>
        </html>
    );
}

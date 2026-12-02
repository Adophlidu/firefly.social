import { Locale } from '@dimensiondev/enums';
import { NuqsAdapter } from 'nuqs/adapters/next/app';

import { LayoutBody } from '#/app/layout-body.js';
import { RootDocument } from '#/app/root-document.js';
import { AgentProvider } from '#/components/AgentProvider.js';
import { NotFoundView } from '#/components/NotFoundView.js';
import { createSiteMetadata } from '#/helpers/createSiteMetadata.js';
import { setupLocaleFromParams } from '#/i18n/static.js';

export const metadata = createSiteMetadata('/');

// Unmatched URLs land here: the root layout sits under `[locale]`, so there is no app-level
// layout to compose a 404 from, and this file renders the whole document itself.
// The root not-found boundary must not touch dynamic APIs (cookies/headers). In Next 16 a
// dynamic API here forces every route in the app to render as ƒ Dynamic, silently disabling
// ISR/CDN caching site-wide. Hardcode Locale.en instead of reading the locale cookie — this
// mirrors [locale]/not-found.tsx, which also hardcodes Locale.en.
// No <Suspense> needed: AgentProvider no longer reads useSearchParams() (it uses
// useSyncExternalStore), and NuqsAdapter carries its own internal Suspense boundary.
export default function GlobalNotFound() {
    const locale = Locale.en;
    setupLocaleFromParams(locale);

    return (
        <RootDocument lang={locale}>
            <AgentProvider>
                <LayoutBody locale={locale}>
                    <NuqsAdapter>
                        <NotFoundView />
                    </NuqsAdapter>
                </LayoutBody>
            </AgentProvider>
        </RootDocument>
    );
}

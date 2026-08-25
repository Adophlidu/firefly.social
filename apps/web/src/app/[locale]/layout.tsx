import { Locale } from '@dimensiondev/enums';
import { LangSetter } from '@dimensiondev/ui/LangSetter';
import { NuqsAdapter } from 'nuqs/adapters/next/app';
import { type ReactNode, Suspense } from 'react';

import { LayoutBody } from '#/app/layout-body.js';
import { AgentProvider } from '#/components/AgentProvider.js';
import { VercelRegion } from '#/components/VercelRegion.js';
import { setupLocaleFromParams } from '#/i18n/static.js';

const LOCALES = Object.values(Locale);

export function generateStaticParams() {
    return LOCALES.map((locale) => ({ locale }));
}

export default async function LocaleLayout({
    children,
    params,
}: {
    children: ReactNode;
    params: Promise<{ locale: string }>;
}) {
    const { locale } = await params;
    const resolved = LOCALES.includes(locale as Locale) ? (locale as Locale) : Locale.en;

    setupLocaleFromParams(resolved);

    return (
        <>
            <LangSetter locale={resolved} />
            <VercelRegion />
            {/* This Suspense is NOT for AgentProvider (which now reads ?agent via
                useSyncExternalStore and never suspends). It stays as the shared
                SSG/CSR-bailout boundary for descendant pages that call
                useSearchParams() without their own boundary (e.g. explore/[explore],
                login/desktop) — removing it breaks their builds. Navigation-time
                suspenders need a closer boundary; reaching this null fallback hides the
                entire app shell. */}
            <Suspense>
                <AgentProvider>
                    <LayoutBody locale={resolved}>
                        <NuqsAdapter>{children}</NuqsAdapter>
                    </LayoutBody>
                </AgentProvider>
            </Suspense>
        </>
    );
}

import { Locale } from '@dimensiondev/enums';
import { NuqsAdapter } from 'nuqs/adapters/next/app';
import type { ReactNode } from 'react';

import { LayoutBody } from '#/app/layout-body.js';
import { RootDocument } from '#/app/root-document.js';
import { AgentProvider } from '#/components/AgentProvider.js';
import { VercelRegion } from '#/components/VercelRegion.js';
import { createSiteMetadata } from '#/helpers/createSiteMetadata.js';
import { setupLocaleFromParams } from '#/i18n/static.js';

const LOCALES = Object.values(Locale);

export const metadata = createSiteMetadata('/');

export const viewport = {
    width: 'device-width',
    initialScale: 1,
};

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
        <RootDocument lang={resolved}>
            <VercelRegion />
            <AgentProvider>
                <LayoutBody locale={resolved}>
                    <NuqsAdapter>{children}</NuqsAdapter>
                </LayoutBody>
            </AgentProvider>
        </RootDocument>
    );
}

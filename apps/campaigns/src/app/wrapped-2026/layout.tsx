import '#/app/wrapped-2026/theme.css';

import { LOCALE_COOKIE } from '@dimensiondev/campaign/i18n/locale';
import { cn } from '@dimensiondev/utils/cn';
import type { Metadata } from 'next';
import { cookies } from 'next/headers.js';
import type { ReactNode } from 'react';

import { AppLanguageSync } from '#/app/wrapped-2026/components/AppLanguageSync.js';
import { Providers } from '#/app/wrapped-2026/components/Providers.js';
import { archivoBlack, spaceGrotesk } from '#/app/wrapped-2026/fonts/index.js';
import { resolveWrappedLocale, WRAPPED_APP_LOCALE_COOKIE } from '#/app/wrapped-2026/locale.js';
import { messages } from '#/app/wrapped-2026/messages/index.js';
import { CampaignDocument } from '#/shared/CampaignDocument.js';
import { SITE_URL } from '#/shared/site.js';

async function getWrappedLocale() {
    const cookieStore = await cookies();
    // App language (in-app) → apps/web `locale` cookie → English. No on-page switcher.
    return resolveWrappedLocale([WRAPPED_APP_LOCALE_COOKIE, LOCALE_COOKIE].map((name) => cookieStore.get(name)?.value));
}

// Share cards of /event/<slug> come from the backend activity; this covers the page opened directly.
export async function generateMetadata(): Promise<Metadata> {
    const { title, description } = messages[await getWrappedLocale()];
    return { metadataBase: new URL(SITE_URL), title, description };
}

export default async function Layout({ children }: { children: ReactNode }) {
    return (
        <CampaignDocument
            messages={messages}
            locale={await getWrappedLocale()}
            className={cn('antialiased', archivoBlack.variable, spaceGrotesk.variable)}
        >
            <AppLanguageSync />
            <Providers>{children}</Providers>
        </CampaignDocument>
    );
}

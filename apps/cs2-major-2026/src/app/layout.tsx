import '#/app/globals.css';

import { VERCEL_ENV } from '@dimensiondev/enums';
import { envs } from '@dimensiondev/envs/cs2-major-2026';
import { cn } from '@dimensiondev/utils/cn';
import { GoogleAnalytics } from '@next/third-parties/google';
import type { Metadata } from 'next';
// @ts-expect-error -- TS7's NodeNext resolution can't find next/headers's types without an exports map (see apps/hotpot/src/app/layout.tsx for the same issue with next/font/google).
import { cookies, headers } from 'next/headers';
import { NextIntlClientProvider } from 'next-intl';
import { getMessages, getTranslations } from 'next-intl/server';

import { TeamLogoTintFilter } from '#/components/Cs2/Bracket/TeamLogo.js';
import { Eruda } from '#/components/Eruda.js';
import { GlobalDataProvider } from '#/components/GlobalDataProvider.js';
import { LanguageSync } from '#/components/LanguageSync.js';
import { QueryClientProviders } from '#/components/QueryClientProviders.js';
import { Toaster } from '#/components/Toaster.js';
import { localeToHtmlLang, localeToOgLocale, resolveActivityLocaleFromCookie } from '#/i18n/locale.js';
import { campaignFontClassName } from '#/lib/fonts.js';

// Telemetry is on by default in every environment; set NEXT_PUBLIC_TELEMETRY=disabled
// to opt out (e.g. tests). GA loads only when NEXT_PUBLIC_GA_ID is configured on
// the Vercel project.
const telemetryEnabled = envs.external.NEXT_PUBLIC_TELEMETRY !== 'disabled';
const gaId = envs.external.NEXT_PUBLIC_GA_ID;

export async function generateMetadata(): Promise<Metadata> {
    const t = await getTranslations('metadata');
    const cookieStore = await cookies();
    const headersList = await headers();
    const locale = resolveActivityLocaleFromCookie(
        cookieStore.get('locale')?.value,
        headersList.get('Accept-Language') ?? undefined,
    );

    // Path includes the /cs2-iframe basePath — public assets are served
    // under it, and without an absolute URL scrapers resolve images relative to
    // the page they crawled (which 404s on the embed wrapper).
    const ogImage = '/cs2-iframe/cs2-assets/hero-bg.jpg';

    return {
        metadataBase: new URL('https://firefly-cs2-major-2026.firefly.social'),
        title: t('title'),
        description: t('description'),
        openGraph: {
            title: t('title'),
            description: t('description'),
            locale: localeToOgLocale[locale],
            type: 'website',
            images: [{ url: ogImage, width: 1280, height: 1100, alt: t('title') }],
        },
        twitter: {
            card: 'summary_large_image',
            title: t('title'),
            description: t('description'),
            images: [ogImage],
        },
        robots: {
            index: true,
            follow: true,
        },
    };
}

export default async function RootLayout({
    children,
}: Readonly<{
    children: React.ReactNode;
}>) {
    const messages = await getMessages();
    const cookieStore = await cookies();
    const headersList = await headers();
    const locale = resolveActivityLocaleFromCookie(
        cookieStore.get('locale')?.value,
        headersList.get('Accept-Language') ?? undefined,
    );
    const htmlLang = localeToHtmlLang[locale];

    return (
        <html lang={htmlLang}>
            <body className={cn(campaignFontClassName, 'antialiased')}>
                {telemetryEnabled && gaId ? <GoogleAnalytics gaId={gaId} /> : null}
                <TeamLogoTintFilter />
                <LanguageSync />
                {envs.external.NEXT_PUBLIC_VERCEL_ENV !== VERCEL_ENV.Production && <Eruda />}
                <NextIntlClientProvider locale={locale} messages={messages}>
                    <>
                        <Toaster />
                        <QueryClientProviders>
                            <GlobalDataProvider>{children}</GlobalDataProvider>
                        </QueryClientProviders>
                    </>
                </NextIntlClientProvider>
            </body>
        </html>
    );
}

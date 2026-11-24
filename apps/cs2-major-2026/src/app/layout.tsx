import '#/app/globals.css';

import { Eruda } from '@dimensiondev/campaign/components/Eruda';
import { Toaster } from '@dimensiondev/campaign/components/Toaster';
import { LanguageSync } from '@dimensiondev/campaign/i18n/LanguageSync';
import { localeToHtmlLang } from '@dimensiondev/campaign/i18n/locale';
import { createCampaignMetadata } from '@dimensiondev/campaign/i18n/metadata';
import { getRequestLocale } from '@dimensiondev/campaign/i18n/requestLocale';
import { VERCEL_ENV } from '@dimensiondev/enums';
import { envs } from '@dimensiondev/envs/cs2-major-2026';
import { cn } from '@dimensiondev/utils/cn';
import { GoogleAnalytics } from '@next/third-parties/google';
import type { Metadata } from 'next';
import { NextIntlClientProvider } from 'next-intl';
import { getMessages, getTranslations } from 'next-intl/server';

import { TeamLogoTintFilter } from '#/components/Cs2/Bracket/TeamLogo.js';
import { Providers } from '#/components/Providers.js';
import { campaignFontClassName } from '#/lib/fonts.js';

// Telemetry is on by default in every environment; set NEXT_PUBLIC_TELEMETRY=disabled
// to opt out (e.g. tests). GA loads only when NEXT_PUBLIC_GA_ID is configured on
// the Vercel project.
const telemetryEnabled = envs.external.NEXT_PUBLIC_TELEMETRY !== 'disabled';
const gaId = envs.external.NEXT_PUBLIC_GA_ID;

export async function generateMetadata(): Promise<Metadata> {
    const t = await getTranslations('metadata');

    return createCampaignMetadata({
        siteUrl: 'https://firefly-cs2-major-2026.firefly.social',
        title: t('title'),
        description: t('description'),
        locale: await getRequestLocale(),
        // Under the /cs2-iframe basePath, where public assets are served.
        ogImage: { url: '/cs2-iframe/cs2-assets/hero-bg.jpg', width: 1280, height: 1100 },
    });
}

export default async function RootLayout({
    children,
}: Readonly<{
    children: React.ReactNode;
}>) {
    const messages = await getMessages();
    const locale = await getRequestLocale();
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
                        <Providers>{children}</Providers>
                    </>
                </NextIntlClientProvider>
            </body>
        </html>
    );
}

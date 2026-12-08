import { Eruda } from '@dimensiondev/campaign/components/Eruda';
import { Toaster } from '@dimensiondev/campaign/components/Toaster';
import { LanguageSync } from '@dimensiondev/campaign/i18n/LanguageSync';
import { type Locale, localeToHtmlLang } from '@dimensiondev/campaign/i18n/locale';
import { getRequestLocale } from '@dimensiondev/campaign/i18n/requestLocale';
import { VERCEL_ENV } from '@dimensiondev/enums';
import { envs } from '@dimensiondev/envs/campaigns';
import { GoogleAnalytics } from '@next/third-parties/google';
import { type AbstractIntlMessages, NextIntlClientProvider } from 'next-intl';
import type { ReactNode } from 'react';

const gaId = envs.external.NEXT_PUBLIC_TELEMETRY !== 'disabled' ? envs.external.NEXT_PUBLIC_GA_ID : '';

interface Props {
    messages: Record<Locale, AbstractIntlMessages>;
    /** Only for a campaign with more languages than the shared three: a key of its `messages`. */
    locale?: string;
    /** Font variables and other classes of the campaign's `<body>`. */
    className?: string;
    children: ReactNode;
}

/** The `<html>` document of one campaign. Each campaign's layout is a root layout and renders it. */
export async function CampaignDocument({ messages, locale: ownLocale, className, children }: Props) {
    const locale = ownLocale ?? (await getRequestLocale());
    const htmlLang: Record<string, string> = localeToHtmlLang;
    const allMessages: Record<string, AbstractIntlMessages> = messages;

    return (
        <html lang={htmlLang[locale] ?? locale}>
            <body className={className}>
                {gaId ? <GoogleAnalytics gaId={gaId} /> : null}
                <LanguageSync />
                {envs.external.NEXT_PUBLIC_VERCEL_ENV !== VERCEL_ENV.Production ? <Eruda /> : null}
                <NextIntlClientProvider locale={locale} messages={allMessages[locale]}>
                    <Toaster />
                    {children}
                </NextIntlClientProvider>
            </body>
        </html>
    );
}

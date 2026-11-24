import type { Metadata } from 'next';

import { type Locale, localeToOgLocale } from '#/i18n/locale.js';

export interface CampaignMetadataOptions {
    /** The standalone production origin, e.g. `https://firefly-cs2-major-2026.firefly.social`. */
    siteUrl: string;
    title: string;
    description: string;
    locale: Locale;
    /**
     * Share image. The path includes the app's `basePath` (public assets are served under it), and
     * `siteUrl` makes it absolute, or scrapers resolve it against the embed wrapper and 404.
     */
    ogImage: { url: string; width: number; height: number };
}

/** Title, Open Graph and Twitter card metadata for a campaign page. */
export function createCampaignMetadata({
    siteUrl,
    title,
    description,
    locale,
    ogImage,
}: CampaignMetadataOptions): Metadata {
    return {
        metadataBase: new URL(siteUrl),
        title,
        description,
        openGraph: {
            title,
            description,
            locale: localeToOgLocale[locale],
            type: 'website',
            images: [{ ...ogImage, alt: title }],
        },
        twitter: {
            card: 'summary_large_image',
            title,
            description,
            images: [ogImage.url],
        },
        robots: {
            index: true,
            follow: true,
        },
    };
}

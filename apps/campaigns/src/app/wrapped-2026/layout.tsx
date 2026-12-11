import '#/app/wrapped-2026/theme.css';

import { getRequestLocale } from '@dimensiondev/campaign/i18n/requestLocale';
import type { Metadata } from 'next';
import type { ReactNode } from 'react';

import { Providers } from '#/app/wrapped-2026/components/Providers.js';
import abFont from '#/app/wrapped-2026/fonts/AB.ttf';
import sgFont from '#/app/wrapped-2026/fonts/SG.ttf';
import { messages } from '#/app/wrapped-2026/messages/index.js';
import { CampaignDocument } from '#/shared/CampaignDocument.js';
import { SITE_URL } from '#/shared/site.js';

// Share cards of /event/<slug> come from the backend activity; this covers the page opened directly.
export async function generateMetadata(): Promise<Metadata> {
    const { title, description } = messages[await getRequestLocale()];
    return { metadataBase: new URL(SITE_URL), title, description };
}

export default function Layout({ children }: { children: ReactNode }) {
    return (
        <CampaignDocument messages={messages} className="antialiased">
            {/* Start font downloads before CSS discovers @font-face. */}
            <link rel="preload" href={abFont} as="font" type="font/ttf" crossOrigin="anonymous" />
            <link rel="preload" href={sgFont} as="font" type="font/ttf" crossOrigin="anonymous" />
            <Providers>{children}</Providers>
        </CampaignDocument>
    );
}

import '#/app/gta6/theme.css';

import { getRequestLocale } from '@dimensiondev/campaign/i18n/requestLocale';
import { cn } from '@dimensiondev/utils/cn';
import type { Metadata } from 'next';
import type { ReactNode } from 'react';

import { Providers } from '#/app/gta6/components/Providers.js';
import { fontClassName } from '#/app/gta6/fonts.js';
import { messages } from '#/app/gta6/messages/index.js';
import { CampaignDocument } from '#/shared/CampaignDocument.js';
import { SITE_URL } from '#/shared/site.js';

// Share cards of /event/<slug> come from the backend activity; this covers the page opened directly.
export async function generateMetadata(): Promise<Metadata> {
    const { title, description } = messages[await getRequestLocale()];
    return { metadataBase: new URL(SITE_URL), title: `GTA 6 x Polymarket ${title}`, description };
}

export default function Layout({ children }: { children: ReactNode }) {
    return (
        <CampaignDocument messages={messages} className={cn(fontClassName, 'font-sans antialiased')}>
            <Providers>{children}</Providers>
        </CampaignDocument>
    );
}

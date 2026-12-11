import '#/app/wrapped-2026/theme.css';

import { getRequestLocale } from '@dimensiondev/campaign/i18n/requestLocale';
import { cn } from '@dimensiondev/utils/cn';
import type { Metadata } from 'next';
import type { ReactNode } from 'react';

import { Providers } from '#/app/wrapped-2026/components/Providers.js';
import { fontClassName } from '#/app/wrapped-2026/fonts.js';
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
        <CampaignDocument messages={messages} className={cn(fontClassName, 'antialiased')}>
            <Providers>{children}</Providers>
        </CampaignDocument>
    );
}

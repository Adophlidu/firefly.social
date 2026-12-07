import '#/app/_starter/theme.css';

import { getRequestLocale } from '@dimensiondev/campaign/i18n/requestLocale';
import type { Metadata } from 'next';
import type { ReactNode } from 'react';

import { Providers } from '#/app/_starter/components/Providers.js';
import { messages } from '#/app/_starter/messages/index.js';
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
            <Providers>{children}</Providers>
        </CampaignDocument>
    );
}

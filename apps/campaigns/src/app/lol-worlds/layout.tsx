import '#/app/lol-worlds/theme.css';

import { createCampaignMetadata } from '@dimensiondev/campaign/i18n/metadata';
import { getRequestLocale } from '@dimensiondev/campaign/i18n/requestLocale';
import { cn } from '@dimensiondev/utils/cn';
import type { Metadata } from 'next';
import type { ReactNode } from 'react';

import { Providers } from '#/app/lol-worlds/components/Providers.js';
import { lolFontClassName } from '#/app/lol-worlds/fonts.js';
import ogImage from '#/app/lol-worlds/images/og.jpg';
import { messages } from '#/app/lol-worlds/messages/index.js';
import { CampaignDocument } from '#/shared/CampaignDocument.js';
import { SITE_URL } from '#/shared/site.js';

export async function generateMetadata(): Promise<Metadata> {
    const locale = await getRequestLocale();
    const { title, description } = messages[locale].metadata;

    return createCampaignMetadata({
        siteUrl: SITE_URL,
        title,
        description,
        locale,
        ogImage: { url: ogImage.src, width: ogImage.width, height: ogImage.height },
    });
}

export default function Layout({ children }: { children: ReactNode }) {
    return (
        <CampaignDocument messages={messages} className={cn(lolFontClassName, 'antialiased')}>
            <Providers>{children}</Providers>
        </CampaignDocument>
    );
}

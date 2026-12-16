import '#/app/cs2/theme.css';

import { createCampaignMetadata } from '@dimensiondev/campaign/i18n/metadata';
import { getRequestLocale } from '@dimensiondev/campaign/i18n/requestLocale';
import { cn } from '@dimensiondev/utils/cn';
import type { Metadata } from 'next';
import type { ReactNode } from 'react';

import { TeamLogoTintFilter } from '#/app/cs2/components/Bracket/TeamLogo.js';
import { Providers } from '#/app/cs2/components/Providers.js';
import { campaignFontClassName } from '#/app/cs2/fonts.js';
import ogImage from '#/app/cs2/images/hero-bg.jpg';
import { messages } from '#/app/cs2/messages/index.js';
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
        <CampaignDocument messages={messages} className={cn(campaignFontClassName, 'antialiased')}>
            <TeamLogoTintFilter />
            <Providers>{children}</Providers>
        </CampaignDocument>
    );
}

import '#/app/firefly-is-back/theme.css';

import type { Metadata } from 'next';
import { cookies } from 'next/headers.js';
import type { ReactNode } from 'react';

import { Providers } from '#/app/firefly-is-back/components/Providers.js';
import { fontClassName } from '#/app/firefly-is-back/fonts.js';
import { NOTICE_LOCALE_COOKIE, resolveNoticeLocale } from '#/app/firefly-is-back/locale.js';
import { messages } from '#/app/firefly-is-back/messages/index.js';
import { CampaignDocument } from '#/shared/CampaignDocument.js';
import { SITE_URL } from '#/shared/site.js';

async function getNoticeLocale() {
    return resolveNoticeLocale((await cookies()).get(NOTICE_LOCALE_COOKIE)?.value);
}

// Share cards of /event/<slug> come from the backend activity; this covers the page opened directly.
export async function generateMetadata(): Promise<Metadata> {
    const { title, description } = messages[await getNoticeLocale()];
    return { metadataBase: new URL(SITE_URL), title, description };
}

export default async function Layout({ children }: { children: ReactNode }) {
    return (
        <CampaignDocument
            messages={messages}
            locale={await getNoticeLocale()}
            className={`${fontClassName} font-sans antialiased`}
        >
            <Providers>{children}</Providers>
        </CampaignDocument>
    );
}

import '#/app/hotpot/theme.css';

import { LOCALE_COOKIE } from '@dimensiondev/campaign/i18n/locale';
import { cn } from '@dimensiondev/utils/cn';
import type { Metadata } from 'next';
import { cookies, headers } from 'next/headers.js';
import type { ReactNode } from 'react';

import { LanguageSwitcher } from '#/app/hotpot/components/LanguageSwitcher.js';
import { hotpotFontClassName } from '#/app/hotpot/fonts.js';
import { HOTPOT_LOCALE_COOKIE, resolveHotpotLocale } from '#/app/hotpot/locale.js';
import { messages } from '#/app/hotpot/messages/index.js';
import { CampaignDocument } from '#/shared/CampaignDocument.js';

export const metadata: Metadata = {
    title: 'Web3 Hotpot Giveaway - Haidilao Singapore × Firefly',
    description:
        "Complete decentralized social quests during Singapore's blockchain golden week to win an official SG$50 no-minimum-spend Haidilao voucher!",
};

export default async function Layout({ children }: { children: ReactNode }) {
    const cookieStore = await cookies();
    const locale = resolveHotpotLocale(
        [cookieStore.get(HOTPOT_LOCALE_COOKIE)?.value, cookieStore.get(LOCALE_COOKIE)?.value],
        (await headers()).get('Accept-Language'),
    );

    return (
        <CampaignDocument
            messages={messages}
            locale={locale}
            className={cn(
                hotpotFontClassName,
                'font-hans selection:bg-brand-yellow selection:text-brand-deepred text-[#1A1818] antialiased',
            )}
        >
            <LanguageSwitcher />
            {children}
        </CampaignDocument>
    );
}

import '#/app/globals.css';

import { classNames } from '@dimensiondev/utils/classNames';
import type { Metadata } from 'next';
// @ts-expect-error -- TS7's NodeNext resolution can't find next/font/google's types without an exports map (see apps/web/src/fonts/hotpot.ts).
import { Chango, Fredoka, Noto_Sans_SC, Space_Mono } from 'next/font/google';
import type { ReactNode } from 'react';

import { LangSync } from '#/components/LangSync.js';
import { LanguageSwitcher } from '#/components/LanguageSwitcher.js';
import { LinguiClientProvider } from '#/components/LinguiClientProvider.js';
import { bungee } from '#/fonts/bungee/index.js';
import { rise } from '#/fonts/rise/index.js';

const chango = Chango({
    weight: '400',
    subsets: ['latin'],
    variable: '--font-chango-nf',
});

const fredoka = Fredoka({
    weight: ['400', '600', '700'],
    subsets: ['latin'],
    variable: '--font-fredoka-nf',
});

const notoSansSC = Noto_Sans_SC({
    weight: ['500', '700', '900'],
    subsets: ['latin'],
    variable: '--font-noto-sans-sc-nf',
});

const spaceMono = Space_Mono({
    weight: '700',
    style: ['normal', 'italic'],
    subsets: ['latin'],
    variable: '--font-space-mono-nf',
});

// Metadata stays in the source locale (English) and isn't resolved per-request: reading
// the client's Accept-Language here (via next/headers) would force this route from a
// static, CDN-cacheable page into server-rendered-on-every-request — a bad tradeoff for
// a marketing splash page shared over a live-event QR code. The client-side locale
// switch below (LinguiClientProvider + LanguageSwitcher) covers on-page content instead.
export const metadata: Metadata = {
    title: 'Web3 Hotpot Giveaway - Haidilao Singapore × Firefly',
    description:
        "Complete decentralized social quests during Singapore's blockchain golden week to win an official SG$50 no-minimum-spend Haidilao voucher!",
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
    return (
        <html
            lang="en"
            className={classNames(
                'scroll-smooth',
                bungee.variable,
                chango.variable,
                fredoka.variable,
                notoSansSC.variable,
                spaceMono.variable,
                rise.variable,
            )}
        >
            <body className="font-hans selection:bg-brand-yellow selection:text-brand-deepred text-[#1A1818] antialiased">
                <LinguiClientProvider locale="en">
                    <LangSync />
                    <LanguageSwitcher />
                    {children}
                </LinguiClientProvider>
            </body>
        </html>
    );
}

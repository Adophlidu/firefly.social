import '#/app/globals.css';

import { classNames } from '@dimensiondev/utils/classNames';
import type { Metadata } from 'next';
// @ts-expect-error -- TS7's NodeNext resolution can't find next/font/google's types without an exports map (see apps/web/src/fonts/hotpot.ts).
import { Bungee, Chango, Fredoka, Noto_Sans_SC, Space_Mono } from 'next/font/google';
import type { ReactNode } from 'react';

import { rise } from '#/fonts/rise/index.js';

const bungee = Bungee({
    weight: '400',
    subsets: ['latin'],
    variable: '--font-bungee-nf',
});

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

export const metadata: Metadata = {
    title: 'Web3 Hotpot Giveaway - Haidilao Singapore × Firefly',
    description: '在新加坡区块链黄金周期间完成去中心化社交任务，抽取官方 SG$50 海底捞无门槛代金券！',
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
    return (
        <html
            lang="zh-CN"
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
                {children}
            </body>
        </html>
    );
}

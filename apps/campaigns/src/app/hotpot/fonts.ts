import { cn } from '@dimensiondev/utils/cn';
// @ts-expect-error -- TS7's NodeNext resolution can't find next/font/google's types without an exports map.
import { Chango, Fredoka, Noto_Sans_SC, Space_Mono } from 'next/font/google';

import { bungee } from '#/app/hotpot/fonts/bungee/index.js';
import { rise } from '#/app/hotpot/fonts/rise/index.js';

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

export const hotpotFontClassName = cn(
    bungee.variable,
    chango.variable,
    fredoka.variable,
    notoSansSC.variable,
    spaceMono.variable,
    rise.variable,
);

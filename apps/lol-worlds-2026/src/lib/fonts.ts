import {
    Anton,
    Bungee,
    Inter,
    Space_Grotesk, // @ts-expect-error -- TS7's NodeNext resolution can't find next/font/google's types without an exports map (see apps/hotpot/src/app/layout.tsx).
} from 'next/font/google';

/** Figma display face — hero H1 line 1 ("LOL Worlds 2026"). */
export const bungee = Bungee({
    subsets: ['latin'],
    weight: '400',
    variable: '--font-bungee',
    display: 'swap',
});

/** Figma condensed display face — headings, big numbers, countdown, prices. */
export const anton = Anton({
    subsets: ['latin'],
    weight: '400',
    variable: '--font-anton',
    display: 'swap',
});

/** Figma UI face — labels, numbers, table text. */
export const spaceGrotesk = Space_Grotesk({
    subsets: ['latin'],
    weight: ['300', '400', '500', '600', '700'],
    variable: '--font-space-grotesk',
    display: 'swap',
});

/** Figma body face. */
export const inter = Inter({
    subsets: ['latin'],
    variable: '--font-inter',
    display: 'swap',
});

export const lolFontClassName = `${bungee.variable} ${anton.variable} ${spaceGrotesk.variable} ${inter.variable}`;

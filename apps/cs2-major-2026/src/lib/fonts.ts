import {
    Inter,
    JetBrains_Mono,
    Oswald,
    Poppins,
    Rajdhani,
    Space_Grotesk, // @ts-expect-error -- TS7's NodeNext resolution can't find next/font/google's types without an exports map (see apps/hotpot/src/app/layout.tsx).
} from 'next/font/google';

/** Figma display face: headings, countdown digits, buttons. */
const oswald = Oswald({
    subsets: ['latin'],
    weight: ['500', '700'],
    variable: '--font-oswald',
    display: 'swap',
});

/** Figma mono face: labels, tables, chips. */
const jetbrainsMono = JetBrains_Mono({
    subsets: ['latin'],
    weight: ['400', '700'],
    variable: '--font-jetbrains-mono',
    display: 'swap',
});

/** Figma hero subtitle face. */
const rajdhani = Rajdhani({
    subsets: ['latin'],
    weight: '700',
    variable: '--font-rajdhani',
    display: 'swap',
});

/** Figma body face. */
const spaceGrotesk = Space_Grotesk({
    subsets: ['latin'],
    weight: ['400', '500', '700'],
    variable: '--font-space-grotesk',
    display: 'swap',
});

/** My Rewards page faces (the light, app-styled screen). */
const inter = Inter({
    subsets: ['latin'],
    weight: ['400', '500', '600'],
    variable: '--font-inter',
    display: 'swap',
});

const poppins = Poppins({
    subsets: ['latin'],
    weight: '600',
    variable: '--font-poppins',
    display: 'swap',
});

export const campaignFontClassName = `${oswald.variable} ${jetbrainsMono.variable} ${rajdhani.variable} ${spaceGrotesk.variable} ${inter.variable} ${poppins.variable}`;

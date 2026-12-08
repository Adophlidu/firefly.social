// @ts-expect-error -- TS7's NodeNext resolution can't find next/font/google's types without an exports map.
import { Instrument_Sans, Space_Grotesk } from 'next/font/google';

/** Headings. */
const spaceGrotesk = Space_Grotesk({
    subsets: ['latin'],
    weight: ['600', '700'],
    display: 'swap',
    variable: '--font-space-grotesk-nf',
});

/** Body text and labels. */
const instrumentSans = Instrument_Sans({
    subsets: ['latin'],
    weight: ['400', '600', '700'],
    display: 'swap',
    variable: '--font-instrument-sans-nf',
});

export const fontClassName = `${spaceGrotesk.variable} ${instrumentSans.variable}`;

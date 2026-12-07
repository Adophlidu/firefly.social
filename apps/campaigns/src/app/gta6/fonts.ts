// @ts-expect-error -- TS7's NodeNext resolution can't find next/font/google's types without an exports map (see apps/hotpot/src/app/layout.tsx).
import { Chivo, Outfit } from 'next/font/google';

/** Display face for the headings. */
const chivo = Chivo({ subsets: ['latin'], weight: ['700', '900'], display: 'swap', variable: '--font-chivo-nf' });

/** Numeric and label face. */
const outfit = Outfit({ subsets: ['latin'], weight: ['600', '700'], display: 'swap', variable: '--font-outfit-nf' });

export const fontClassName = `${chivo.variable} ${outfit.variable}`;

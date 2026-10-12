// @ts-expect-error -- next/font/google has no exports map, so tsc cannot resolve its types
import { Inter } from 'next/font/google';

// Mirrors apps/web/src/fonts/inter.ts; used for the blank-chat headline.
export const inter = Inter({
    subsets: ['latin'],
    display: 'swap',
    variable: '--font-inter',
});

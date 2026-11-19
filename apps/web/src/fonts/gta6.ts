// @ts-expect-error next/font/google ships no type entry that resolves under this module setting (same as inter.ts)
import { Chivo, Outfit } from 'next/font/google';

/** Display face for the GTA 6 campaign page headings. */
export const gta6Chivo = Chivo({
    subsets: ['latin'],
    weight: ['700', '900'],
    display: 'swap',
    preload: false,
    variable: '--font-gta6-chivo',
});

/** Numeric and label face for the GTA 6 campaign page. */
export const gta6Outfit = Outfit({
    subsets: ['latin'],
    weight: ['600', '700'],
    display: 'swap',
    preload: false,
    variable: '--font-gta6-outfit',
});

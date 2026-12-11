import { cn } from '@dimensiondev/utils/cn';
// @ts-expect-error -- TS7's NodeNext resolution can't find next/font/local's types without an exports map.
import localFont from 'next/font/local';

const ab = localFont({
    src: './fonts/AB.ttf',
    variable: '--font-ab-nf',
    display: 'swap',
    preload: true,
});

const sg = localFont({
    src: './fonts/SG.ttf',
    variable: '--font-sg-nf',
    display: 'swap',
    preload: true,
});

export const fontClassName = cn(ab.variable, sg.variable);

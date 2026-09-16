// @ts-expect-error -- TS7's NodeNext resolution can't find next/font/local's types without an exports map (see apps/hotpot/src/app/layout.tsx for the same issue with next/font/google).
import localFont from 'next/font/local';

export const rise: ReturnType<typeof localFont> = localFont({
    src: './Rise.woff2',
    variable: '--font-rise-nf',
    display: 'swap',
    preload: true,
});

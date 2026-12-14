// @ts-expect-error -- TS7's NodeNext resolution can't find next/font/local's types without an exports map.
import localFont from 'next/font/local';

export const archivoBlack: ReturnType<typeof localFont> = localFont({
    src: './ArchivoBlack.woff2',
    weight: '400',
    variable: '--font-archivo-black',
    display: 'swap',
});

export const spaceGrotesk: ReturnType<typeof localFont> = localFont({
    src: './SpaceGrotesk.woff2',
    weight: '300 700',
    variable: '--font-space-grotesk',
    display: 'swap',
});

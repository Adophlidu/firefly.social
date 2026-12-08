// @ts-expect-error -- TS7's NodeNext resolution can't find next/font/local's types without an exports map.
import localFont from 'next/font/local';

export const bungee: ReturnType<typeof localFont> = localFont({
    src: './Bungee-Regular.ttf',
    variable: '--font-bungee-nf',
    display: 'swap',
    preload: true,
});

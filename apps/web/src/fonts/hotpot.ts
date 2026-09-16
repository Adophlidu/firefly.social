// @ts-expect-error
import { Bungee, Chango, Fredoka, Noto_Sans_SC, Space_Mono } from 'next/font/google';

// Fonts for the firefly-hotpot-iframe promo page only. Scoped via the
// `variable` CSS custom property and applied to that page's own wrapper, so
// they never affect the rest of the app.
export const hotpotBungee = Bungee({
    weight: '400',
    subsets: ['latin'],
    display: 'swap',
    variable: '--font-hotpot-bungee',
});

export const hotpotChango = Chango({
    weight: '400',
    subsets: ['latin'],
    display: 'swap',
    variable: '--font-hotpot-chango',
});

export const hotpotFredoka = Fredoka({
    weight: ['400', '600', '700'],
    subsets: ['latin'],
    display: 'swap',
    variable: '--font-hotpot-fredoka',
});

export const hotpotNotoSansSC = Noto_Sans_SC({
    weight: ['500', '700', '900'],
    subsets: ['latin'],
    display: 'swap',
    variable: '--font-hotpot-noto-sans-sc',
});

export const hotpotSpaceMono = Space_Mono({
    weight: '700',
    style: ['normal', 'italic'],
    subsets: ['latin'],
    display: 'swap',
    variable: '--font-hotpot-space-mono',
});

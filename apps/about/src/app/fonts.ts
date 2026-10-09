import { Inter, JetBrains_Mono, Space_Grotesk } from 'next/font/google';

export const spaceGrotesk = Space_Grotesk({
    subsets: ['latin'],
    weight: ['300', '400', '500', '600'],
    variable: '--font-space-grotesk',
    display: 'block',
});

export const jetbrainsMono = JetBrains_Mono({
    subsets: ['latin'],
    variable: '--font-jetbrains-mono',
    display: 'block',
});

/** Phone-frame UI only — dense app chrome reads better in Inter than the marketing body font. */
export const inter = Inter({
    subsets: ['latin'],
    variable: '--font-inter',
    display: 'block',
});

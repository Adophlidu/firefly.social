import '#/styles/globals.css';

import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';

import { inter, jetbrainsMono, spaceGrotesk } from '#/app/fonts.js';
import { GridOverlay } from '#/components/GridOverlay.js';
import { VercelTelemetry } from '#/components/VercelTelemetry.js';

export const metadata: Metadata = {
    metadataBase: new URL('https://firefly.social'),
    title: 'Firefly ✨ The everything app for Web3 natives',
    description:
        'The social app for exploring what\u2019s happening onchain. Connect, collaborate, and grow influence in the decentralized space.',
    icons: {
        icon: '/about/firefly.svg',
    },
    alternates: {
        canonical: 'https://firefly.social/about',
    },
    openGraph: {
        title: 'Firefly ✨ The everything app for Web3 natives',
        description: 'Firefly is a social app for exploring what\u2019s happening onchain.',
        url: 'https://firefly.social/about',
        type: 'website',
        locale: 'en-US',
        siteName: 'Firefly',
    },
    twitter: {
        card: 'summary_large_image',
        title: 'Firefly: The everything app for Web3 natives',
        site: '@thefireflyapp',
        creator: '@thefireflyapp',
        description: 'Firefly is a social app for exploring what\u2019s happening onchain.',
    },
    robots: {
        index: true,
        follow: true,
    },
};

export const viewport: Viewport = {
    width: 'device-width',
    initialScale: 1,
    viewportFit: 'cover',
    themeColor: '#08050f',
};

export default function RootLayout({
    children,
}: Readonly<{
    children: ReactNode;
}>) {
    return (
        <html
            lang="en"
            className={`${spaceGrotesk.variable} ${jetbrainsMono.variable} ${inter.variable}`}
            suppressHydrationWarning
        >
            <body>
                {children}
                <GridOverlay />
                <VercelTelemetry />
            </body>
        </html>
    );
}

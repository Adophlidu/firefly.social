import type { NextConfig } from 'next';

export const headersConfig: NonNullable<NextConfig['headers']> = async () => {
    // Get the site URL for the payment method manifest Link header
    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://firefly.social';

    return [
        {
            source: '/(.*)?', // Matches all pages
            headers: [
                {
                    key: 'Referrer-Policy',
                    value: 'origin-when-cross-origin',
                },
                {
                    key: 'Strict-Transport-Security',
                    value: 'max-age=63072000; includeSubDomains; preload',
                },
                {
                    key: 'X-Frame-Options',
                    value: 'SAMEORIGIN',
                },
                {
                    key: 'X-Content-Type-Options',
                    value: 'nosniff', // Prevent MIME type sniffing
                },
                {
                    // Legacy auditor; '1; mode=block' can itself be abused for leaks, so browsers
                    // that still honour the header are told to keep it off. CSP covers XSS.
                    key: 'X-XSS-Protection',
                    value: '0',
                },
                {
                    // Features the site never uses; also denies them to every embedded iframe.
                    key: 'Permissions-Policy',
                    value: 'camera=(), microphone=(), geolocation=(), payment=()',
                },
                {
                    key: 'Link',
                    value: `<${siteUrl}/.well-known/payment-method-manifest.json>; rel="payment-method-manifest"`,
                },
                // CSP is set by the proxy (src/proxy/handlers/cspHandler.ts): report-only in
                // production, enforced in development. There is no nonce; the pre-paint inline
                // scripts in app/root-document.tsx are allow-listed by sha256 hash.

                // last tried Mar 2026, Chrome not sending SEC-CH-Width of <img>.
                // {
                //     key: 'Accept-CH',
                //     // some CDNs response to this. e.g. https://imagekit.io/docs/image-transformation#client-hints
                //     value: 'Sec-CH-DPR, Sec-CH-Width',
                // },
            ],
        },
        {
            source: '/next-debug.log',
            headers: [
                {
                    key: 'Cache-Control',
                    value: 'public, max-age=0, must-revalidate',
                },
            ],
        },
    ];
};

import { FESTIVE_SKIN_INIT_SCRIPT_CSP_HASH } from '@dimensiondev/utils/festiveSkin';
import { NextRequest, NextResponse } from 'next/server.js';
import { describe, expect, test } from 'vitest';

import { handleCSP } from '#/proxy/handlers/cspHandler.js';

describe('CSP handler', () => {
    test('allows the Orb Chat Supabase HTTP and WebSocket origins', () => {
        const response = handleCSP(new NextRequest('https://firefly.social/messages'), () => NextResponse.next());
        const policy =
            response?.headers.get('Content-Security-Policy') ??
            response?.headers.get('Content-Security-Policy-Report-Only');

        expect(policy).toContain('https://ruiftgqhbghujyxlnjql.supabase.co');
        expect(policy).toContain('wss://ruiftgqhbghujyxlnjql.supabase.co');
    });

    test('allows blob workers for background realtime heartbeats', () => {
        const response = handleCSP(new NextRequest('https://firefly.social/messages'), () => NextResponse.next());
        const policy =
            response?.headers.get('Content-Security-Policy') ??
            response?.headers.get('Content-Security-Policy-Report-Only');

        expect(policy).toContain("worker-src 'self' blob:");
    });

    test('allows Firefly UI catalog origins for rewritten /ui assets', () => {
        const response = handleCSP(new NextRequest('https://firefly.social/ui'), () => NextResponse.next());
        const policy =
            response?.headers.get('Content-Security-Policy') ??
            response?.headers.get('Content-Security-Policy-Report-Only');

        expect(policy).toContain('https://firefly-social-ui.firefly.social');
        expect(policy).toContain('https://firefly-social-ui-staging.firefly.social');
        expect(policy).toContain('https://firefly-social-ui-canary.firefly.social');
    });

    test('allows YouTube embed origins for article iframes', () => {
        const response = handleCSP(new NextRequest('https://firefly.social/article/nuq9lqfv4g3d'), () =>
            NextResponse.next(),
        );
        const policy =
            response?.headers.get('Content-Security-Policy') ??
            response?.headers.get('Content-Security-Policy-Report-Only');

        expect(policy).toContain('frame-src');
        expect(policy).toContain('youtube.com');
        expect(policy).toContain('*.youtube.com');
        expect(policy).toContain('youtube-nocookie.com');
        expect(policy).toContain('*.youtube-nocookie.com');
    });

    test('allows Vercel Sandbox preview origins for the Media Viewer iframe', () => {
        const response = handleCSP(new NextRequest('https://firefly.social/chat'), () => NextResponse.next());
        const policy =
            response?.headers.get('Content-Security-Policy') ??
            response?.headers.get('Content-Security-Policy-Report-Only');

        expect(policy).toContain('frame-src');
        expect(policy).toContain('https://*.vercel.run');
    });

    test('allows Hyperliquid HTTP and WebSocket origins', () => {
        const response = handleCSP(new NextRequest('https://firefly.social/perpetuals'), () => NextResponse.next());
        const policy =
            response?.headers.get('Content-Security-Policy') ??
            response?.headers.get('Content-Security-Policy-Report-Only');

        expect(policy).toContain('https://api.hyperliquid.xyz');
        expect(policy).toContain('wss://api.hyperliquid.xyz');
        expect(policy).toContain('https://api.hyperliquid-testnet.xyz');
        expect(policy).toContain('wss://api.hyperliquid-testnet.xyz');
    });

    test('allows the Polymarket PolyBolt live price socket', () => {
        const response = handleCSP(new NextRequest('https://firefly.social/prediction'), () => NextResponse.next());
        const policy =
            response?.headers.get('Content-Security-Policy') ??
            response?.headers.get('Content-Security-Policy-Report-Only');

        expect(policy).toContain('wss://ws-live-v2.polymarket.com');
    });

    test('does not send violation reports', () => {
        const response = handleCSP(new NextRequest('https://firefly.social/'), () => NextResponse.next());
        const policy =
            response?.headers.get('Content-Security-Policy') ??
            response?.headers.get('Content-Security-Policy-Report-Only');

        expect(policy).not.toContain('report-uri');
        expect(policy).not.toContain('report-to');
        expect(response?.headers.has('Reporting-Endpoints')).toBe(false);
    });

    test('restricts embedding, base URL, plugins and form targets', () => {
        const response = handleCSP(new NextRequest('https://firefly.social/'), () => NextResponse.next());
        const policy =
            response?.headers.get('Content-Security-Policy') ??
            response?.headers.get('Content-Security-Policy-Report-Only');
        const directives = policy?.split('; ') ?? [];

        expect(directives).toContain("frame-ancestors 'self'");
        expect(directives).toContain("base-uri 'self'");
        expect(directives).toContain("object-src 'none'");

        const formAction = directives.find((directive) => directive.startsWith('form-action '));
        expect(formAction).toContain("'self'");
        expect(formAction).toContain('https://appleid.apple.com');
        expect(formAction).toContain('https://accounts.google.com');
        expect(formAction).toContain('https://api.twitter.com');
        expect(formAction).toContain('https://x.com');
    });

    test("allows the GIF CDN to be fetched, but not the provider's API", () => {
        const response = handleCSP(new NextRequest('https://firefly.social/gif'), () => NextResponse.next());
        const policy =
            response?.headers.get('Content-Security-Policy') ??
            response?.headers.get('Content-Security-Policy-Report-Only');

        const connectSrc = policy?.split('; ').find((directive) => directive.startsWith('connect-src '));

        // downloadMediaObjects() fetches the picked GIF from static.klipy.com
        // before upload, so the CDN needs connect-src, not just img-src.
        expect(connectSrc).toContain('static.klipy.com');
        // The listing API is proxied by our own worker, so the browser never
        // reaches the provider directly.
        expect(connectSrc).not.toContain('gifs.bsky.app');
    });

    test('allows the pre-paint Christmas skin script by hash', () => {
        const response = handleCSP(new NextRequest('https://firefly.social/'), () => NextResponse.next());
        const policy =
            response?.headers.get('Content-Security-Policy') ??
            response?.headers.get('Content-Security-Policy-Report-Only');
        const scriptSrc = policy?.split('; ').find((directive) => directive.startsWith('script-src '));

        // Development allows 'unsafe-inline' instead of hashes, so the hash is only listed outside it.
        if (scriptSrc?.includes("'unsafe-inline'")) return;
        expect(scriptSrc).toContain(FESTIVE_SKIN_INIT_SCRIPT_CSP_HASH);
    });
});

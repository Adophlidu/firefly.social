import { NextRequest } from 'next/server.js';
import { beforeEach, describe, expect, test, vi } from 'vitest';

const { warn } = vi.hoisted(() => ({ warn: vi.fn() }));

vi.mock('#/libs/Logger.js', () => ({ logger: { warn, info: vi.fn(), error: vi.fn(), debug: vi.fn() } }));

import { POST } from '#/app/api/beacon/csp/route.js';

function invoke(body: string, contentType: string | null = 'application/csp-report', headers: HeadersInit = {}) {
    return POST(
        new NextRequest('https://firefly.social/api/beacon/csp', {
            method: 'POST',
            headers: { ...(contentType ? { 'content-type': contentType } : {}), ...headers },
            body,
        }),
    );
}

describe('POST /api/beacon/csp', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    test('logs a compact summary of a report-uri violation and answers 204', async () => {
        const response = await invoke(
            JSON.stringify({
                'csp-report': {
                    'document-uri': 'https://firefly.social/settings?sid=abc',
                    'effective-directive': 'connect-src',
                    'blocked-uri': 'https://evil.example/collect?token=1',
                    disposition: 'report',
                },
            }),
        );

        expect(response.status).toBe(204);
        expect(warn).toHaveBeenCalledTimes(1);
        expect(warn).toHaveBeenCalledWith(
            'CSP violation',
            expect.objectContaining({
                documentUrl: 'https://firefly.social/settings',
                effectiveDirective: 'connect-src',
                blockedUrl: 'https://evil.example/collect',
            }),
        );
        expect(JSON.stringify(warn.mock.calls)).not.toContain('token=1');
    });

    test('accepts Reporting API batches', async () => {
        const response = await invoke(
            JSON.stringify([
                { type: 'csp-violation', body: { blockedURL: 'inline', effectiveDirective: 'script-src-elem' } },
                { type: 'csp-violation', body: { blockedURL: 'eval', effectiveDirective: 'script-src' } },
            ]),
            'application/reports+json',
        );

        expect(response.status).toBe(204);
        expect(warn).toHaveBeenCalledTimes(2);
    });

    test('rejects other content types without reading the body', async () => {
        expect((await invoke('{}', 'application/json')).status).toBe(415);
        expect((await invoke('{}', null)).status).toBe(415);
        expect(warn).not.toHaveBeenCalled();
    });

    test('rejects oversized bodies', async () => {
        const declared = await invoke('{}', 'application/csp-report', { 'content-length': String(1024 * 1024) });
        expect(declared.status).toBe(413);

        const actual = await invoke(`{"csp-report":{"blocked-uri":"${'x'.repeat(70 * 1024)}"}}`);
        expect(actual.status).toBe(413);
        expect(warn).not.toHaveBeenCalled();
    });

    test('swallows malformed bodies with 204 and logs nothing', async () => {
        const response = await invoke('not json');

        expect(response.status).toBe(204);
        expect(warn).not.toHaveBeenCalled();
    });
});

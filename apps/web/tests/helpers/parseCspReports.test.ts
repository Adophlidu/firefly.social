import { describe, expect, test } from 'vitest';

import { isCspReportContentType, parseCspReports } from '#/helpers/parseCspReports.js';

describe('isCspReportContentType', () => {
    test('accepts the report-uri and Reporting API media types, ignoring parameters', () => {
        expect(isCspReportContentType('application/csp-report')).toBe(true);
        expect(isCspReportContentType('application/reports+json; charset=utf-8')).toBe(true);
        expect(isCspReportContentType('Application/CSP-Report')).toBe(true);
    });

    test('rejects everything else', () => {
        expect(isCspReportContentType(null)).toBe(false);
        expect(isCspReportContentType('application/json')).toBe(false);
        expect(isCspReportContentType('text/plain')).toBe(false);
    });
});

describe('parseCspReports', () => {
    test('summarizes a legacy report-uri body and strips query strings', () => {
        const body = JSON.stringify({
            'csp-report': {
                'document-uri': 'https://firefly.social/profile/alice?sid=secret#hash',
                referrer: 'https://evil.example/?token=abc',
                'violated-directive': 'script-src',
                'effective-directive': 'script-src-elem',
                'original-policy': "default-src 'self'; script-src 'self'",
                disposition: 'report',
                'blocked-uri': 'https://cdn.example/lib.js?v=1&user=bob',
                'line-number': 12,
                'column-number': 7,
                'source-file': 'https://firefly.social/_next/static/chunks/app.js?x=1',
                'status-code': 200,
                'script-sample': 'a'.repeat(100),
            },
        });

        expect(parseCspReports(body)).toEqual([
            {
                documentUrl: 'https://firefly.social/profile/alice',
                effectiveDirective: 'script-src-elem',
                blockedUrl: 'https://cdn.example/lib.js',
                sourceFile: 'https://firefly.social/_next/static/chunks/app.js',
                lineNumber: 12,
                columnNumber: 7,
                disposition: 'report',
                sample: 'a'.repeat(40),
            },
        ]);
    });

    test('summarizes Reporting API bodies and skips reports of other types', () => {
        const body = JSON.stringify([
            {
                type: 'csp-violation',
                age: 10,
                url: 'https://firefly.social/',
                body: {
                    documentURL: 'https://firefly.social/?agent=firefly_app',
                    blockedURL: 'inline',
                    effectiveDirective: 'script-src-elem',
                    disposition: 'report',
                    lineNumber: 3,
                },
            },
            { type: 'deprecation', body: { id: 'x' } },
            'garbage',
        ]);

        expect(parseCspReports(body)).toEqual([
            {
                documentUrl: 'https://firefly.social/',
                effectiveDirective: 'script-src-elem',
                blockedUrl: 'inline',
                sourceFile: undefined,
                lineNumber: 3,
                columnNumber: undefined,
                disposition: 'report',
                sample: undefined,
            },
        ]);
    });

    test('caps the number of reports per request', () => {
        const body = JSON.stringify(
            Array.from({ length: 50 }, () => ({ type: 'csp-violation', body: { blockedURL: 'eval' } })),
        );

        expect(parseCspReports(body)).toHaveLength(10);
    });

    test('returns nothing for malformed input', () => {
        expect(parseCspReports('not json')).toEqual([]);
        expect(parseCspReports('{}')).toEqual([]);
        expect(parseCspReports('{"csp-report": "string"}')).toEqual([]);
        expect(parseCspReports('42')).toEqual([]);
    });
});

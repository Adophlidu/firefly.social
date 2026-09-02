import { describe, expect, it } from 'vitest';

import {
    isAllowedSandboxPreviewUrl,
    parseSandboxPreviewPayload,
    sandboxPreviewKind,
    sandboxPreviewOpensInPane,
    sandboxPreviewPageName,
} from '#/sandboxPreview.js';

describe('isAllowedSandboxPreviewUrl', () => {
    it('accepts https vercel.run hosts', () => {
        expect(isAllowedSandboxPreviewUrl('https://sb-1uw01wtihd93.vercel.run/page')).toBe(true);
        expect(isAllowedSandboxPreviewUrl('https://example.vercel.run/index.html')).toBe(true);
    });

    it('rejects http and off-allowlist hosts', () => {
        expect(isAllowedSandboxPreviewUrl('https://example.com')).toBe(false);
        expect(isAllowedSandboxPreviewUrl('http://sb-1uw01wtihd93.vercel.run')).toBe(false);
    });
});

describe('sandboxPreviewPageName', () => {
    it('returns null for the site root', () => {
        expect(sandboxPreviewPageName('https://sb-1.vercel.run')).toBeNull();
        expect(sandboxPreviewPageName('https://sb-1.vercel.run/')).toBeNull();
        expect(sandboxPreviewPageName('https://sb-1.vercel.run/index.html')).toBeNull();
    });

    it('uses the last path segment', () => {
        expect(sandboxPreviewPageName('https://sb-1.vercel.run/about')).toBe('about');
        expect(sandboxPreviewPageName('https://sb-1.vercel.run/docs/guide.html')).toBe('guide.html');
    });
});

describe('sandboxPreviewKind', () => {
    it('classifies by pathname extension', () => {
        expect(sandboxPreviewKind('https://sb-1.vercel.run/doc.pdf')).toBe('pdf');
        expect(sandboxPreviewKind('https://sb-1.vercel.run/README.md')).toBe('markdown');
        expect(sandboxPreviewKind('https://sb-1.vercel.run/notes.markdown')).toBe('markdown');
        expect(sandboxPreviewKind('https://sb-1.vercel.run/')).toBe('html');
        expect(sandboxPreviewKind('https://sb-1.vercel.run/about')).toBe('html');
        expect(sandboxPreviewKind('https://sb-1.vercel.run/page.html')).toBe('html');
        expect(sandboxPreviewKind('https://sb-1.vercel.run/data.json')).toBe('external');
        expect(sandboxPreviewOpensInPane('html')).toBe(true);
        expect(sandboxPreviewOpensInPane('external')).toBe(false);
    });
});

describe('parseSandboxPreviewPayload', () => {
    it('reads an allowlisted url and kind', () => {
        expect(
            parseSandboxPreviewPayload({
                url: 'https://example.vercel.run/index.html',
                kind: 'html',
                ref: 'sandbox-1',
            }),
        ).toEqual({
            url: 'https://example.vercel.run/index.html',
            kind: 'html',
            ref: 'sandbox-1',
        });
    });

    it('keeps an optional title and drops a blank one', () => {
        expect(
            parseSandboxPreviewPayload({
                url: 'https://example.vercel.run/report.pdf',
                kind: 'pdf',
                title: 'Q2 report',
            }),
        ).toEqual({
            url: 'https://example.vercel.run/report.pdf',
            kind: 'pdf',
            title: 'Q2 report',
        });
        expect(
            parseSandboxPreviewPayload({
                url: 'https://example.vercel.run/report.pdf',
                kind: 'pdf',
                title: '',
            })?.title,
        ).toBeUndefined();
    });

    it('rejects a payload the host would not open', () => {
        expect(parseSandboxPreviewPayload({ url: 'https://example.com/index.html', kind: 'html' })).toBeNull();
        expect(parseSandboxPreviewPayload({ url: 'http://example.vercel.run/index.html', kind: 'html' })).toBeNull();
        expect(parseSandboxPreviewPayload({ url: 'https://example.vercel.run/index.html', kind: 'site' })).toBeNull();
        expect(parseSandboxPreviewPayload({ kind: 'html' })).toBeNull();
    });
});

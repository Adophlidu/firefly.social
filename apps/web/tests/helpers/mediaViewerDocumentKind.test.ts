import { describe, expect, it } from 'vitest';

import { mediaViewerDocumentKind, mediaViewerProxyUrl } from '#/helpers/mediaViewerDocumentKind.js';

describe('mediaViewerDocumentKind', () => {
    it('classifies pdf and markdown by pathname', () => {
        expect(mediaViewerDocumentKind('https://sb-1.vercel.run/doc.pdf')).toBe('pdf');
        expect(mediaViewerDocumentKind('https://sb-1.vercel.run/README.md')).toBe('markdown');
        expect(mediaViewerDocumentKind('https://sb-1.vercel.run/notes.markdown')).toBe('markdown');
        expect(mediaViewerDocumentKind('https://sb-1.vercel.run/')).toBe('html');
        expect(mediaViewerDocumentKind('https://sb-1.vercel.run/about')).toBe('html');
        expect(mediaViewerDocumentKind('https://sb-1.vercel.run/page.html')).toBe('html');
        expect(mediaViewerDocumentKind('https://sb-1.vercel.run/data.json')).toBe('external');
    });

    it('never frames a non-web URL or an unparsable one', () => {
        expect(mediaViewerDocumentKind('javascript:alert(1)')).toBe('external');
        expect(mediaViewerDocumentKind('data:text/html,<script>alert(1)</script>')).toBe('external');
        expect(mediaViewerDocumentKind('blob:https://firefly.social/abc')).toBe('external');
        expect(mediaViewerDocumentKind('not a url')).toBe('external');
        expect(mediaViewerDocumentKind('')).toBe('external');
    });
});

describe('mediaViewerProxyUrl', () => {
    it('points at the chat sandbox-preview proxy', () => {
        const url = 'https://sb-1.vercel.run/doc.pdf';
        expect(mediaViewerProxyUrl(url, 'inline')).toBe(
            `/chat-iframe/api/sandbox-preview?url=${encodeURIComponent(url)}&inline=1`,
        );
        expect(mediaViewerProxyUrl(url, 'download')).toBe(
            `/chat-iframe/api/sandbox-preview?url=${encodeURIComponent(url)}&download=1`,
        );
    });
});

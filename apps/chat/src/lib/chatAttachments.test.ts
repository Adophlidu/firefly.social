import { describe, expect, it } from 'vitest';

import {
    buildAttachmentUserContent,
    isCompressibleImageType,
    isHeicImageType,
    MAX_CHAT_ATTACHMENTS,
    prepareChatAttachment,
    resolveAttachmentMediaType,
} from '#/lib/chatAttachments.js';

describe('isCompressibleImageType', () => {
    it('re-encodes jpeg, png, webp, gif, and heic only', () => {
        expect(isCompressibleImageType('image/jpeg')).toBe(true);
        expect(isCompressibleImageType('image/png')).toBe(true);
        expect(isCompressibleImageType('image/webp')).toBe(true);
        expect(isCompressibleImageType('image/gif')).toBe(true);
        expect(isCompressibleImageType('image/heic')).toBe(true);
        expect(isHeicImageType('image/heif')).toBe(true);
        expect(isCompressibleImageType('image/svg+xml')).toBe(false);
        expect(isCompressibleImageType('application/pdf')).toBe(false);
    });
});

describe('resolveAttachmentMediaType', () => {
    it('prefers the browser-reported type', () => {
        expect(resolveAttachmentMediaType({ name: 'report.pdf', type: 'application/pdf' })).toBe('application/pdf');
    });

    it('falls back to the extension when the browser reports none', () => {
        expect(resolveAttachmentMediaType({ name: 'notes.MD', type: '' })).toBe('text/markdown');
        expect(resolveAttachmentMediaType({ name: 'config.yml', type: '' })).toBe('application/yaml');
        expect(resolveAttachmentMediaType({ name: 'deck.pptx', type: '' })).toBe(
            'application/vnd.openxmlformats-officedocument.presentationml.presentation',
        );
    });

    it('uses octet-stream for unknown or missing extensions', () => {
        expect(resolveAttachmentMediaType({ name: 'blob.bin', type: '' })).toBe('application/octet-stream');
        expect(resolveAttachmentMediaType({ name: 'Makefile', type: '' })).toBe('application/octet-stream');
    });
});

describe('prepareChatAttachment', () => {
    it('passes a document through byte for byte', async () => {
        const result = await prepareChatAttachment(new File(['a,b\n1,2\n'], 'rows.csv', { type: '' }));
        expect(result.ok).toBe(true);
        if (!result.ok) return;
        expect(result.draft.filename).toBe('rows.csv');
        expect(result.draft.mediaType).toBe('text/csv');
        expect(new TextDecoder().decode(result.draft.bytes)).toBe('a,b\n1,2\n');
        URL.revokeObjectURL(result.draft.previewUrl);
    });

    it('rejects an empty file', async () => {
        const result = await prepareChatAttachment(new File([], 'empty.txt', { type: 'text/plain' }));
        expect(result).toEqual({ ok: false, error: { kind: 'empty', filename: 'empty.txt' } });
    });

    it('rejects a document over 10 MB', async () => {
        const big = new File([new Uint8Array(10 * 1024 * 1024 + 1)], 'big.pdf', { type: 'application/pdf' });
        const result = await prepareChatAttachment(big);
        expect(result).toEqual({ ok: false, error: { kind: 'too-large', filename: 'big.pdf' } });
    });
});

describe('buildAttachmentUserContent', () => {
    it('omits the text part when the prompt is empty', () => {
        const bytes = new Uint8Array([1, 2, 3]);
        const parts = buildAttachmentUserContent('', [{ bytes, mediaType: 'image/png', filename: 'shot.png' }]);
        expect(parts).toHaveLength(1);
        expect(parts[0]).toMatchObject({ type: 'file', mediaType: 'image/png', filename: 'shot.png' });
        expect(parts[0]?.type === 'file' && parts[0].data).toMatch(/^data:image\/png;base64,/);
    });

    it('puts text first, then one file part per attachment', () => {
        const parts = buildAttachmentUserContent('summarize these', [
            { bytes: new Uint8Array([1]), mediaType: 'image/jpeg', filename: 'a.jpg' },
            { bytes: new Uint8Array([2]), mediaType: 'application/pdf', filename: 'b.pdf' },
        ]);
        expect(parts[0]).toEqual({ type: 'text', text: 'summarize these' });
        expect(parts).toHaveLength(3);
        expect(parts[1]).toMatchObject({ type: 'file', filename: 'a.jpg' });
        expect(parts[2]).toMatchObject({ type: 'file', mediaType: 'application/pdf', filename: 'b.pdf' });
    });
});

describe('limits', () => {
    it('caps a turn at ten attachments', () => {
        expect(MAX_CHAT_ATTACHMENTS).toBe(10);
    });
});

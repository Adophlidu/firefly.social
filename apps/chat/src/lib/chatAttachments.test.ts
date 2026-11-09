import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
    buildAttachmentUserContent,
    isCompressibleImageType,
    isHeicImageType,
    MAX_CHAT_ATTACHMENTS,
    prepareChatAttachment,
    resolveAttachmentMediaType,
} from '#/lib/chatAttachments.js';

const { uploadArtifact } = vi.hoisted(() => ({ uploadArtifact: vi.fn() }));

vi.mock('#/lib/artifacts.js', async (importOriginal) => ({
    ...(await importOriginal<typeof import('#/lib/artifacts.js')>()),
    uploadArtifact,
}));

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

    it('rejects a document over 25 MB', async () => {
        const big = new File([new Uint8Array(25 * 1024 * 1024 + 1)], 'big.pdf', { type: 'application/pdf' });
        const result = await prepareChatAttachment(big);
        expect(result).toEqual({ ok: false, error: { kind: 'too-large', filename: 'big.pdf' } });
    });

    it('rejects a type the library does not store', async () => {
        const result = await prepareChatAttachment(new File(['x'], 'config.yml', { type: '' }));
        expect(result).toEqual({ ok: false, error: { kind: 'unsupported', filename: 'config.yml' } });
    });
});

describe('buildAttachmentUserContent', () => {
    let nextId = 0;
    beforeEach(() => {
        uploadArtifact.mockReset();
        uploadArtifact.mockImplementation(async () => ({ artifactId: `art${(nextId += 1)}`, latestVersion: 1 }));
    });

    it('omits the text part when the prompt is empty', async () => {
        const bytes = new Uint8Array([1, 2, 3]);
        const parts = await buildAttachmentUserContent('', [
            { id: 'd1', bytes, mediaType: 'image/png', filename: 'shot.png' },
        ]);
        expect(parts).toHaveLength(1);
        expect(parts[0]).toMatchObject({ type: 'file', mediaType: 'image/png', filename: 'shot.png' });
        expect(parts[0]?.type === 'file' && parts[0].data).toMatch(/\/api\/artifacts\/art\d+\/content\?version=1$/);
        expect(uploadArtifact).toHaveBeenCalledWith(expect.any(Blob), { filename: 'shot.png', source: 'chat' });
    });

    it('marks an incognito upload private', async () => {
        await buildAttachmentUserContent(
            '',
            [{ id: 'private-1', bytes: new Uint8Array([1]), mediaType: 'image/png', filename: 'p.png' }],
            { isPrivate: true },
        );
        expect(uploadArtifact).toHaveBeenCalledWith(expect.any(Blob), {
            filename: 'p.png',
            source: 'chat',
            isPrivate: true,
        });
    });

    it('reuses a library file without uploading it again', async () => {
        const parts = await buildAttachmentUserContent('', [
            {
                id: 'd2',
                bytes: new Uint8Array([1]),
                mediaType: 'text/plain',
                filename: 'a.txt',
                artifactUrl: 'https://agent/api/artifacts/x/content?version=3',
            },
        ]);
        expect(parts[0]).toMatchObject({ data: 'https://agent/api/artifacts/x/content?version=3' });
        expect(uploadArtifact).not.toHaveBeenCalled();
    });

    it('uploads a draft once across retries, and again after a failure', async () => {
        uploadArtifact.mockRejectedValueOnce(new Error('offline'));
        const draft = { id: 'd3', bytes: new Uint8Array([1]), mediaType: 'text/plain', filename: 'a.txt' };
        await expect(buildAttachmentUserContent('', [draft])).rejects.toThrow('offline');
        await buildAttachmentUserContent('', [draft]);
        await buildAttachmentUserContent('', [draft]);
        expect(uploadArtifact).toHaveBeenCalledTimes(2);
    });

    it('puts text first, then one file part per attachment', async () => {
        const parts = await buildAttachmentUserContent('summarize these', [
            { id: 'd4', bytes: new Uint8Array([1]), mediaType: 'image/jpeg', filename: 'a.jpg' },
            { id: 'd5', bytes: new Uint8Array([2]), mediaType: 'application/pdf', filename: 'b.pdf' },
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

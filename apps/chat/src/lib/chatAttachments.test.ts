import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
    buildAttachmentUserContent,
    hasUnfinishedChatAttachment,
    isCompressibleImageType,
    isHeicImageType,
    MAX_CHAT_ATTACHMENTS,
    prepareChatAttachment,
    resolveAttachmentMediaType,
    uploadChatAttachment,
} from '#/lib/chatAttachments.js';

const { deleteArtifact, uploadArtifact } = vi.hoisted(() => ({ deleteArtifact: vi.fn(), uploadArtifact: vi.fn() }));

vi.mock('#/lib/artifacts.js', async (importOriginal) => ({
    ...(await importOriginal<typeof import('#/lib/artifacts.js')>()),
    deleteArtifact,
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

describe('uploadChatAttachment', () => {
    const draft = { bytes: new Uint8Array([1, 2, 3]), mediaType: 'image/png', filename: 'shot.png' };

    beforeEach(() => {
        uploadArtifact.mockReset();
        deleteArtifact.mockReset();
        deleteArtifact.mockResolvedValue(undefined);
        uploadArtifact.mockResolvedValue({ artifactId: 'art1', latestVersion: 2 });
    });

    it('resolves to a pinned content URL and the id it can be removed by', async () => {
        const uploaded = await uploadChatAttachment(draft, { onUploadChange: () => undefined });
        expect(uploaded.uploadedArtifactId).toBe('art1');
        expect(uploaded.artifactUrl).toMatch(/\/api\/artifacts\/art1\/content\?version=2$/);
        expect(uploadArtifact).toHaveBeenCalledWith(
            expect.any(Blob),
            expect.objectContaining({ filename: 'shot.png', source: 'chat' }),
        );
    });

    it('marks an incognito upload private', async () => {
        await uploadChatAttachment(draft, { isPrivate: true, onUploadChange: () => undefined });
        expect(uploadArtifact).toHaveBeenCalledWith(
            expect.any(Blob),
            expect.objectContaining({ filename: 'shot.png', source: 'chat', isPrivate: true }),
        );
    });

    it('reports once per percent, then processing when every byte is sent', async () => {
        uploadArtifact.mockImplementation(async (_blob, options: { onProgress: (fraction: number) => void }) => {
            for (const fraction of [0.1, 0.101, 0.5, 1, 1]) options.onProgress(fraction);
            return { artifactId: 'art1', latestVersion: 1 };
        });
        const changes: unknown[] = [];
        await uploadChatAttachment(draft, { onUploadChange: (upload) => changes.push(upload) });
        expect(changes).toEqual([
            { status: 'uploading', progress: 0.1 },
            { status: 'uploading', progress: 0.5 },
            { status: 'processing' },
        ]);
    });

    it('deletes a file whose upload was aborted as the response arrived', async () => {
        const controller = new AbortController();
        uploadArtifact.mockImplementation(async () => {
            controller.abort();
            return { artifactId: 'late', latestVersion: 1 };
        });
        await expect(
            uploadChatAttachment(draft, { signal: controller.signal, onUploadChange: () => undefined }),
        ).rejects.toMatchObject({ name: 'AbortError' });
        expect(deleteArtifact).toHaveBeenCalledWith('late');
    });

    it('passes a failure on without deleting anything', async () => {
        uploadArtifact.mockRejectedValue(new Error('offline'));
        await expect(uploadChatAttachment(draft, { onUploadChange: () => undefined })).rejects.toThrow('offline');
        expect(deleteArtifact).not.toHaveBeenCalled();
    });
});

describe('hasUnfinishedChatAttachment', () => {
    it('holds a send until every file has its content URL', () => {
        expect(hasUnfinishedChatAttachment([])).toBe(false);
        expect(hasUnfinishedChatAttachment([{ artifactUrl: 'https://agent/a' }])).toBe(false);
        expect(hasUnfinishedChatAttachment([{ artifactUrl: 'https://agent/a' }, {}])).toBe(true);
    });
});

describe('buildAttachmentUserContent', () => {
    const uploaded = {
        mediaType: 'image/jpeg',
        filename: 'a.jpg',
        artifactUrl: 'https://agent/api/artifacts/a/content?version=1',
    };

    it('omits the text part when the prompt is empty', () => {
        const parts = buildAttachmentUserContent('', [uploaded]);
        expect(parts).toEqual([
            { type: 'file', data: uploaded.artifactUrl, mediaType: 'image/jpeg', filename: 'a.jpg' },
        ]);
    });

    it('puts text first, then one file part per attachment', () => {
        const parts = buildAttachmentUserContent('summarize these', [
            uploaded,
            { mediaType: 'application/pdf', filename: 'b.pdf', artifactUrl: 'https://agent/api/artifacts/b/content' },
        ]);
        expect(parts[0]).toEqual({ type: 'text', text: 'summarize these' });
        expect(parts).toHaveLength(3);
        expect(parts[1]).toMatchObject({ type: 'file', filename: 'a.jpg' });
        expect(parts[2]).toMatchObject({ type: 'file', mediaType: 'application/pdf', filename: 'b.pdf' });
    });

    it('refuses a file that has not finished uploading', () => {
        expect(() => buildAttachmentUserContent('', [{ mediaType: 'image/png', filename: 'p.png' }])).toThrow(
            'p.png has not finished uploading',
        );
    });
});

describe('limits', () => {
    it('caps a turn at ten attachments', () => {
        expect(MAX_CHAT_ATTACHMENTS).toBe(10);
    });
});

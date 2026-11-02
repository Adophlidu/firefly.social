import { describe, expect, it } from 'vitest';

import {
    mergeSandboxFileRecord,
    pickSandboxFileEvictions,
    type SandboxFileRecord,
    sandboxPreviewProxyUrl,
    sortSandboxFiles,
} from '#/sandboxFiles.js';

function record(overrides: Partial<SandboxFileRecord>): SandboxFileRecord {
    return {
        url: 'https://sb-1.vercel.run/a.html',
        sessionId: 's1',
        title: null,
        kind: 'html',
        createdAt: 0,
        expiresAt: null,
        size: null,
        savedAt: null,
        contentType: null,
        ...overrides,
    };
}

describe('mergeSandboxFileRecord', () => {
    it('creates a record stamped with the first sighting', () => {
        const next = mergeSandboxFileRecord(
            null,
            { url: 'https://sb-1.vercel.run/a.html', sessionId: 's1', kind: 'html', expiresAt: null },
            42,
        );
        expect(next).toEqual(record({ createdAt: 42 }));
    });

    it('keeps the first sighting, the saved copy and a known title or expiry', () => {
        const existing = record({ createdAt: 1, title: 'Report', expiresAt: 99, size: 10, savedAt: 5 });
        const next = mergeSandboxFileRecord(
            existing,
            { url: existing.url, sessionId: 's1', kind: 'html', expiresAt: null },
            200,
        );
        expect(next).toEqual(existing);
    });

    it('takes a newer title and expiry', () => {
        const next = mergeSandboxFileRecord(
            record({ title: 'Old', expiresAt: 1 }),
            { url: 'https://sb-1.vercel.run/a.html', sessionId: 's1', title: 'New', kind: 'html', expiresAt: 2 },
            0,
        );
        expect(next.title).toBe('New');
        expect(next.expiresAt).toBe(2);
    });
});

describe('pickSandboxFileEvictions', () => {
    it('keeps everything under the cap', () => {
        expect(pickSandboxFileEvictions([record({ size: 10, savedAt: 1 })], 10)).toEqual([]);
    });

    it('drops the least recently saved copies until the total fits', () => {
        const records = [
            record({ url: 'https://sb-1.vercel.run/new', size: 6, savedAt: 3 }),
            record({ url: 'https://sb-1.vercel.run/old', size: 6, savedAt: 1 }),
            record({ url: 'https://sb-1.vercel.run/mid', size: 6, savedAt: 2 }),
            record({ url: 'https://sb-1.vercel.run/none' }),
        ];
        expect(pickSandboxFileEvictions(records, 10)).toEqual([
            'https://sb-1.vercel.run/old',
            'https://sb-1.vercel.run/mid',
        ]);
    });
});

describe('sortSandboxFiles', () => {
    it('lists the newest first', () => {
        const sorted = sortSandboxFiles([record({ url: 'a', createdAt: 1 }), record({ url: 'b', createdAt: 2 })]);
        expect(sorted.map((item) => item.url)).toEqual(['b', 'a']);
    });
});

describe('sandboxPreviewProxyUrl', () => {
    it('builds the chat proxy URL', () => {
        expect(sandboxPreviewProxyUrl('https://sb-1.vercel.run/a b', 'download')).toBe(
            '/chat-iframe/api/sandbox-preview?url=https%3A%2F%2Fsb-1.vercel.run%2Fa+b&download=1',
        );
    });
});

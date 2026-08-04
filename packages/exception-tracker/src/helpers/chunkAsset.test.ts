import { describe, expect, it } from 'vitest';

import { extractChunkAsset } from '@/helpers/classifyError.js';

describe('extractChunkAsset', () => {
    describe('Turbopack format (Next 16)', () => {
        const message = 'Failed to load chunk /_next/static/chunks/chunk_R4a8k.js?dpl=dpl_Ab1c2D3e4F from module 456';

        it('extracts the chunk asset path without the query string', () => {
            expect(extractChunkAsset(message).chunkAsset).toBe('/_next/static/chunks/chunk_R4a8k.js');
        });

        it('extracts the dpl deployment id as the version', () => {
            expect(extractChunkAsset(message).chunkVersion).toBe('dpl_Ab1c2D3e4F');
        });
    });

    describe('accepts Error or string', () => {
        it('reads the message off an Error instance', () => {
            const out = extractChunkAsset(
                new Error('Failed to load chunk /_next/static/chunks/x.js?dpl=dpl_Zz9 from module 1'),
            );
            expect(out.chunkAsset).toBe('/_next/static/chunks/x.js');
            expect(out.chunkVersion).toBe('dpl_Zz9');
        });

        it('accepts a raw string', () => {
            const out = extractChunkAsset('Failed to load chunk /_next/static/chunks/x.js?dpl=dpl_Zz9 from module 1');
            expect(out.chunkAsset).toBe('/_next/static/chunks/x.js');
            expect(out.chunkVersion).toBe('dpl_Zz9');
        });
    });

    describe('edge cases', () => {
        it('parses the asset when there is no dpl version suffix', () => {
            const out = extractChunkAsset('Failed to load chunk /_next/static/chunks/x.js from module 1');
            expect(out.chunkAsset).toBe('/_next/static/chunks/x.js');
            expect(out.chunkVersion).toBeUndefined();
        });

        it('parses the version when the asset path is absent', () => {
            const out = extractChunkAsset('something?dpl=dpl_Only from elsewhere');
            expect(out.chunkVersion).toBe('dpl_Only');
            expect(out.chunkAsset).toBeUndefined();
        });

        it('returns {} when nothing matches', () => {
            expect(extractChunkAsset('ChunkLoadError')).toEqual({});
            expect(extractChunkAsset('')).toEqual({});
        });

        it('matches legacy /static (non-_next) asset paths', () => {
            const out = extractChunkAsset('Loading chunk 9 failed. (/static/chunks/9.a1b2.js?dpl=dpl_Q1)');
            expect(out.chunkAsset).toBe('/static/chunks/9.a1b2.js');
            expect(out.chunkVersion).toBe('dpl_Q1');
        });

        it('matches /_next/static/css assets', () => {
            const out = extractChunkAsset('Failed to load chunk /_next/static/css/app.css?dpl=dpl_Css from module 2');
            expect(out.chunkAsset).toBe('/_next/static/css/app.css');
            expect(out.chunkVersion).toBe('dpl_Css');
        });
    });
});

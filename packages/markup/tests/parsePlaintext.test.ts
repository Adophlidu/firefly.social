import { describe, expect, it } from 'vitest';

import { parsePlaintext } from '#/parsePlaintext.js';
import { FARCASTER_POST } from './fixtures.js';

describe('parsePlaintext — Farcaster post', () => {
    const doc = parsePlaintext(FARCASTER_POST);

    it('is all paragraphs — no markdown blocks', () => {
        expect(new Set(doc.blocks.map((b) => b.type))).toEqual(new Set(['paragraph']));
    });

    it('turns single newlines into hard breaks', () => {
        const first = doc.blocks[0]!;
        expect(first.type).toBe('paragraph');
        const kinds = (first as { children: Array<{ type: string }> }).children.map((c) => c.type);
        expect(kinds).toContain('break');
    });

    it('does NOT parse *emphasis*, headings, or `1.` lists', () => {
        const json = JSON.stringify(doc);
        expect(json).not.toContain('"emphasis"');
        expect(json).not.toContain('"heading"');
        expect(json).not.toContain('"list"');
        // the literal text survives verbatim
        expect(json).toContain('*not italic*');
        expect(json).toContain('1. not a list');
    });

    it('folds single newlines to spaces when hardBreaks is false', () => {
        const folded = parsePlaintext('a\nb\n\nc', { hardBreaks: false });
        expect(folded.blocks).toHaveLength(2);
        expect(folded.blocks[0]).toEqual({ type: 'paragraph', children: [{ type: 'text', value: 'a b' }] });
    });

    it('returns an empty document for blank input', () => {
        expect(parsePlaintext('   \n  ')).toEqual({ blocks: [] });
    });
});

describe('parsePlaintext — normalization', () => {
    it('normalizes CRLF to a single hard break', () => {
        const doc = parsePlaintext('a\r\nb');
        expect(doc.blocks).toHaveLength(1);
        expect((doc.blocks[0] as { children: Array<{ type: string }> }).children.map((c) => c.type)).toEqual([
            'text',
            'break',
            'text',
        ]);
    });

    it('collapses 3+ blank lines to one paragraph break (no empty paragraphs)', () => {
        const doc = parsePlaintext('a\n\n\n\n\nb');
        expect(doc.blocks).toHaveLength(2);
        expect(doc.blocks.every((b) => (b as { children: unknown[] }).children.length > 0)).toBe(true);
    });

    it('strips trailing whitespace from each line', () => {
        const doc = parsePlaintext('hello   \nworld\t');
        const texts = (doc.blocks[0] as { children: Array<{ type: string; value?: string }> }).children
            .filter((c) => c.type === 'text')
            .map((c) => c.value);
        expect(texts).toEqual(['hello', 'world']);
    });
});

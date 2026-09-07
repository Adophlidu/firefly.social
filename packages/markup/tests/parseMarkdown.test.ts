import { describe, expect, it } from 'vitest';

import { parseMarkdown } from '#/parseMarkdown.js';
import type { HeadingBlock, ListBlock, TableBlock } from '#/schema.js';
import { MIRROR_BODY, SNAPSHOT_BODY } from './fixtures.js';

describe('parseMarkdown — Snapshot proposal (full GFM)', () => {
    const doc = parseMarkdown(SNAPSHOT_BODY);
    const types = doc.blocks.map((b) => b.type);

    it('produces every GFM block type', () => {
        expect(types).toContain('heading');
        expect(types).toContain('table');
        expect(types).toContain('list');
        expect(types).toContain('blockquote');
        expect(types).toContain('code');
    });

    it('keeps heading levels', () => {
        const headings = doc.blocks.filter((b): b is HeadingBlock => b.type === 'heading');
        expect(headings.map((h) => h.level)).toEqual([1, 2]);
    });

    it('parses the table into header + rows with alignment', () => {
        const table = doc.blocks.find((b): b is TableBlock => b.type === 'table')!;
        expect(table.header.map((c) => textOf(c.children))).toEqual(['Track', 'Allocation']);
        expect(table.align).toEqual(['left', 'right']);
        expect(table.rows).toHaveLength(2);
        expect(textOf(table.rows[0]![1]!.children)).toBe('1,400,000 OP');
    });

    it('distinguishes ordered and unordered lists', () => {
        const lists = doc.blocks.filter((b): b is ListBlock => b.type === 'list');
        expect(lists.map((l) => l.ordered)).toEqual([true, false]);
        expect(lists[0]!.items).toHaveLength(2);
    });

    it('keeps the fenced code block with its language', () => {
        const code = doc.blocks.find((b) => b.type === 'code');
        expect(code).toMatchObject({ type: 'code', lang: 'solidity' });
        expect((code as { value: string }).value).toContain('function execute()');
    });

    it('keeps the strong span inside the summary paragraph', () => {
        const summary = doc.blocks.find((b) => b.type === 'paragraph' && JSON.stringify(b).includes('3,000,000'));
        expect(JSON.stringify(summary)).toContain('"strong"');
    });
});

describe('parseMarkdown — preprocess', () => {
    it('unescapes Mirror \\*\\* when given the preprocess hook', () => {
        const raw = parseMarkdown(MIRROR_BODY);
        expect(JSON.stringify(raw)).not.toContain('"strong"');

        const fixed = parseMarkdown(MIRROR_BODY, {
            preprocess: (s) => s.replace(/\\\*\\\*/g, '**'),
        });
        const heading = fixed.blocks[0]!;
        expect(heading.type).toBe('paragraph');
        expect(JSON.stringify(heading)).toContain('"strong"');
    });
});

function textOf(inlines: Array<{ type: string; value?: string; children?: unknown[] }>): string {
    return inlines.map((n) => (n.type === 'text' ? (n.value ?? '') : textOf((n.children ?? []) as never))).join('');
}

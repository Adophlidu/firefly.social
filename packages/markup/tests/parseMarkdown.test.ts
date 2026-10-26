import { describe, expect, it } from 'vitest';

import { parseMarkdown } from '#/parseMarkdown.js';
import type { Block, BlockquoteBlock, HeadingBlock, ImageBlock, LinkInline, ListBlock, TableBlock } from '#/schema.js';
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

describe('parseMarkdown — plugins', () => {
    it('applies an extra remark transformer plugin', () => {
        const shout = () => (tree: { children: Array<Record<string, unknown>> }) => {
            const visit = (nodes: Array<Record<string, unknown>>) => {
                for (const node of nodes) {
                    if (node.type === 'text' && typeof node.value === 'string') node.value = node.value.toUpperCase();
                    if (Array.isArray(node.children)) visit(node.children as Array<Record<string, unknown>>);
                }
            };
            visit(tree.children);
        };
        const doc = parseMarkdown('quiet words', { plugins: [shout] });
        expect(JSON.stringify(doc)).toContain('QUIET WORDS');
    });
});

describe('parseMarkdown — block structure edges', () => {
    it('nests a list inside a list item', () => {
        const doc = parseMarkdown('- outer\n    - inner a\n    - inner b');
        const outer = doc.blocks[0] as ListBlock;
        expect(outer.type).toBe('list');
        const nested = outer.items[0]!.children.find((b) => b.type === 'list') as ListBlock;
        expect(nested?.items).toHaveLength(2);
    });

    it('keeps an ordered list start number', () => {
        const doc = parseMarkdown('3. three\n4. four');
        expect((doc.blocks[0] as ListBlock).start).toBe(3);
    });

    it('parses a blockquote with multiple child blocks', () => {
        const doc = parseMarkdown('> first para\n>\n> second para');
        const quote = doc.blocks[0] as BlockquoteBlock;
        expect(quote.type).toBe('blockquote');
        expect(quote.children.map((b: Block) => b.type)).toEqual(['paragraph', 'paragraph']);
    });

    it('parses GFM strikethrough', () => {
        expect(JSON.stringify(parseMarkdown('this is ~~gone~~ now'))).toContain('"strikethrough"');
    });

    it('lifts a lone image to a block-level image', () => {
        const doc = parseMarkdown('![alt text](https://img.example/x.png "t")');
        expect(doc.blocks[0]).toEqual({
            type: 'image',
            src: 'https://img.example/x.png',
            alt: 'alt text',
            title: 't',
        } satisfies ImageBlock);
    });

    it('keeps an image inline when it sits among text', () => {
        const doc = parseMarkdown('before ![a](https://img.example/y.png) after');
        const para = doc.blocks[0] as { type: string; children: Array<{ type: string }> };
        expect(para.type).toBe('paragraph');
        expect(para.children.map((c) => c.type)).toEqual(['text', 'image', 'text']);
    });

    it('resolves a reference-style link against its definition', () => {
        const doc = parseMarkdown('see [the docs][d] here\n\n[d]: https://docs.example "Docs"');
        const link = (doc.blocks[0] as { children: Array<{ type: string }> }).children.find(
            (c): c is LinkInline => c.type === 'link',
        )!;
        expect(link).toMatchObject({ href: 'https://docs.example', title: 'Docs' });
    });

    it('carries a link title through', () => {
        const doc = parseMarkdown('[x](https://e.example "hover")');
        const link = (doc.blocks[0] as { children: LinkInline[] }).children[0]!;
        expect(link.title).toBe('hover');
    });

    it('keeps an autolink with an unparseable href as plain text', () => {
        // Spam glues `https://` onto CJK text; the full-width `：` maps to a `:` the host forbids.
        const doc = parseMarkdown('看 https://dexs：ston.fi 吧');
        const para = doc.blocks[0] as { children: Array<{ type: string; value?: string }> };
        expect(para.children.some((c) => c.type === 'link')).toBe(false);
        expect(para.children.map((c) => c.value).join('')).toBe('看 https://dexs：ston.fi 吧');
    });

    it('drops the link but keeps the text of a reference link to an unparseable href', () => {
        const doc = parseMarkdown('see [spam][d]\n\n[d]: https://a：b.example');
        expect(JSON.stringify(doc)).not.toContain('"link"');
        expect(JSON.stringify(doc)).toContain('spam');
    });

    it('still links unicode paths and relative hrefs', () => {
        const doc = parseMarkdown('https://zh.wikipedia.org/wiki/中文 and [me](/profile/x)');
        const links = (doc.blocks[0] as { children: Array<{ type: string }> }).children.filter(
            (c): c is LinkInline => c.type === 'link',
        );
        expect(links.map((l) => l.href)).toEqual(['https://zh.wikipedia.org/wiki/中文', '/profile/x']);
    });

    it('maps a single newline to a hard break when hardBreaks is on', () => {
        const withBreaks = parseMarkdown('line one\nline two', { hardBreaks: true });
        expect(JSON.stringify(withBreaks)).toContain('"break"');
        const without = parseMarkdown('line one\nline two');
        expect(JSON.stringify(without)).not.toContain('"break"');
    });

    it('falls a raw HTML block back to a code block', () => {
        const doc = parseMarkdown('<div class="x">hi</div>');
        expect(doc.blocks[0]).toMatchObject({ type: 'code', lang: 'html' });
    });

    it('returns an empty document for empty input', () => {
        expect(parseMarkdown('')).toEqual({ blocks: [] });
        expect(parseMarkdown('   \n\n  ')).toEqual({ blocks: [] });
    });
});

function textOf(inlines: Array<{ type: string; value?: string; children?: unknown[] }>): string {
    return inlines.map((n) => (n.type === 'text' ? (n.value ?? '') : textOf((n.children ?? []) as never))).join('');
}

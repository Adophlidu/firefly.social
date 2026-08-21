import { describe, expect, it } from 'vitest';

import {
    highlightCommand,
    highlightCommandTree,
    highlightSource,
    highlightSourceTree,
    parseHighlightedHtml,
    splitHighlightNodesByLine,
} from '#/lib/highlightCommand.js';

describe('highlightCommand', () => {
    it('highlights python keywords in a python command', () => {
        const html = highlightCommand("python3 - <<'PY'\nfor s in [1]:\n print(s)\nPY", 'python');
        expect(html).toContain('hljs-keyword');
        expect(html).toContain('for');
    });

    it('escapes HTML in the command source', () => {
        const html = highlightCommand('echo "<script>"', 'bash');
        expect(html).not.toContain('<script>');
        expect(html).toContain('&lt;script&gt;');
    });
});

describe('parseHighlightedHtml', () => {
    it('keeps only hljs spans and decoded text', () => {
        expect(parseHighlightedHtml('<span class="hljs-keyword">for</span> x')).toEqual([
            { type: 'span', className: 'hljs-keyword', children: [{ type: 'text', value: 'for' }] },
            { type: 'text', value: ' x' },
        ]);
    });

    it('drops non-hljs tags instead of rendering them', () => {
        expect(parseHighlightedHtml('<span class="evil">nope</span>')).toEqual([{ type: 'text', value: 'nope' }]);
    });
});

describe('highlightCommandTree', () => {
    it('returns keyword spans for python', () => {
        const tree = highlightCommandTree('for s in [1]:\n pass', 'python');
        const keywords = tree.filter((node) => node.type === 'span' && node.className.includes('hljs-keyword'));
        expect(keywords.length).toBeGreaterThan(0);
    });
});

describe('highlightSource', () => {
    it('highlights typescript keywords', () => {
        const html = highlightSource('const x: string = "hi";', 'typescript');
        expect(html).toContain('hljs-keyword');
        expect(html).toContain('const');
    });

    it('highlights markdown headings', () => {
        const html = highlightSource('# Title', 'markdown');
        expect(html).toContain('hljs-section');
        expect(html).toContain('Title');
    });

    it('leaves unknown languages as escaped plain text', () => {
        const html = highlightSource('a < b', 'plaintext');
        expect(html).toBe('a &lt; b');
        expect(highlightSourceTree('hello', 'plaintext')).toEqual([{ type: 'text', value: 'hello' }]);
    });
});

describe('splitHighlightNodesByLine', () => {
    it('splits text on newlines', () => {
        expect(splitHighlightNodesByLine([{ type: 'text', value: 'a\nb' }])).toEqual([
            [{ type: 'text', value: 'a' }],
            [{ type: 'text', value: 'b' }],
        ]);
    });

    it('keeps span classes when a token crosses a newline', () => {
        expect(
            splitHighlightNodesByLine([
                {
                    type: 'span',
                    className: 'hljs-string',
                    children: [{ type: 'text', value: '"hello\nworld"' }],
                },
            ]),
        ).toEqual([
            [{ type: 'span', className: 'hljs-string', children: [{ type: 'text', value: '"hello' }] }],
            [{ type: 'span', className: 'hljs-string', children: [{ type: 'text', value: 'world"' }] }],
        ]);
    });
});

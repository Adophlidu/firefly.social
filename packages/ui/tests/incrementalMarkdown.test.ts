import { describe, expect, it } from 'vitest';

import { IncrementalMarkdownParser, parseGfm } from '#/incrementalMarkdown.js';

describe('IncrementalMarkdownParser', () => {
    it('re-parses only the source tail once blocks freeze', () => {
        const calls: string[] = [];
        const parser = new IncrementalMarkdownParser((text) => {
            calls.push(text);
            return parseGfm(text);
        });

        const paragraphs = Array.from({ length: 40 }, (_, i) => `Paragraph number ${i} with some words.`);
        let text = '';
        for (const paragraph of paragraphs) {
            text += `${paragraph}\n\n`;
            parser.update(text);
        }

        expect(text.length).toBeGreaterThan(1500);
        const steady = calls.slice(5);
        expect(Math.max(...steady.map((call) => call.length))).toBeLessThan(200);
        expect(steady.every((call) => !call.includes('Paragraph number 0 '))).toBe(true);
        const totalParsed = calls.reduce((sum, call) => sum + call.length, 0);
        expect(totalParsed).toBeLessThan(text.length * 5);
    });

    it('freezes earlier paragraphs while keeping the trailing two unstable', () => {
        const parser = new IncrementalMarkdownParser();
        const paragraphs = Array.from({ length: 6 }, (_, i) => `Paragraph ${i}.`);
        const result = parser.update(paragraphs.join('\n\n'));
        expect(result.frozen.length).toBe(4);
        expect(result.tail.length).toBe(2);
        expect(result.frozen[0].key).toBe(0);
    });

    it('is idempotent for the same input', () => {
        const parser = new IncrementalMarkdownParser();
        const text = 'One.\n\nTwo.\n\nThree.\n\nFour.';
        const first = parser.update(text);
        const second = parser.update(text);
        expect(second).toBe(first);
    });

    it('resets frozen state when the text diverges instead of appending', () => {
        const parser = new IncrementalMarkdownParser();
        parser.update('alpha\n\nbeta\n\ngamma\n\ndelta');
        const next = parser.update('totally\n\ndifferent\n\ndocument');
        expect(next.generation).toBe(1);
        expect(next.frozen.length + next.tail.length).toBe(3);
    });

    it('keeps an unclosed fence in the unstable tail', () => {
        const parser = new IncrementalMarkdownParser();
        const result = parser.update('Hello.\n\n```ts\nconst x = 1\n');
        expect(result.frozen).toEqual([]);
        expect(result.tail.length).toBeGreaterThan(0);
    });
});

describe('parseGfm', () => {
    function hasDelete(text: string): boolean {
        return JSON.stringify(parseGfm(text)).includes('"type":"delete"');
    }

    it('reads a single tilde as "about", not as strikethrough', () => {
        expect(hasDelete('ETH is worth ~$278k and the rest ~$92k in total.')).toBe(false);
    });

    it('still strikes through a double tilde', () => {
        expect(hasDelete('That was ~~wrong~~ right.')).toBe(true);
    });
});

import { describe, expect, it } from 'vitest';

import type { ChatMessagePart } from '#/chatToolTypes.js';
import { collectMessageSources, parseMessageSources } from '#/messageSources.js';

function text(value: string): ChatMessagePart {
    return { type: 'text', text: value };
}

describe('collectMessageSources', () => {
    it('lists paragraph-end cites first with their page title, then body links', () => {
        const parts: ChatMessagePart[] = [
            text(
                'Risky. See [docs](https://docs.example/guide). [JAMA](https://www.jama.example/a "cite: Concussion study")',
            ),
        ];

        expect(collectMessageSources(parts)).toEqual([
            { url: 'https://www.jama.example/a', hostname: 'jama.example', title: 'Concussion study' },
            { url: 'https://docs.example/guide', hostname: 'docs.example', title: 'docs' },
        ]);
    });

    it('collects markdown links and bare urls once each, skipping images and code', () => {
        const parts = [
            text(
                [
                    '[Example](https://example.com/x) and https://example.com/x again.',
                    '![img](https://img.example/a.png)',
                    '`https://code.example/inline`',
                    '```\nhttps://code.example/block\n```',
                    'Plain https://plain.example/path, then [https://chip.example](https://chip.example).',
                ].join('\n'),
            ),
        ];

        expect(collectMessageSources(parts).map((source) => [source.url, source.title])).toEqual([
            ['https://example.com/x', 'Example'],
            ['https://chip.example', 'chip.example'],
            ['https://plain.example/path', 'plain.example'],
        ]);
    });

    it('keeps balanced parentheses and only trims prose punctuation off bare urls', () => {
        const parts = [
            text(
                '[Mercury](https://en.wikipedia.org/wiki/Mercury_(planet)) and (see https://en.wikipedia.org/wiki/Venus_(planet)). FAQ [here](https://faq.example/q?).',
            ),
        ];

        expect(collectMessageSources(parts).map((source) => source.url)).toEqual([
            'https://en.wikipedia.org/wiki/Mercury_(planet)',
            'https://faq.example/q?',
            'https://en.wikipedia.org/wiki/Venus_(planet)',
        ]);
    });

    it('ignores non-http links and returns nothing for plain text', () => {
        expect(collectMessageSources([text('[mail](mailto:a@b.c) no links here')])).toEqual([]);
    });
});

describe('parseMessageSources', () => {
    it('keeps valid http(s) sources and drops everything else', () => {
        expect(
            parseMessageSources([
                { url: 'https://www.example.com/a', title: 'A', description: 'about a' },
                { url: 'https://example.com/b' },
                { url: 'javascript:alert(1)', title: 'bad' },
                { url: 'https://www.example.com/a', title: 'dupe' },
                'https://example.com/c',
                null,
            ]),
        ).toEqual([
            { url: 'https://www.example.com/a', hostname: 'example.com', title: 'A', description: 'about a' },
            { url: 'https://example.com/b', hostname: 'example.com', title: 'example.com' },
        ]);
    });

    it('returns nothing for a non-array payload', () => {
        expect(parseMessageSources({ url: 'https://example.com' })).toEqual([]);
    });
});

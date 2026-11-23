import type { ChatMessage } from '@dimensiondev/ui/chatToolTypes';
import { formatLocalTime } from '@dimensiondev/ui/formatLocalTime';
import { describe, expect, it } from 'vitest';

import { extractAssistantSummary, shouldNotifyOnTurnEnd } from '#/lib/turnSummary.js';

function assistant(parts: ChatMessage['parts']): ChatMessage {
    return { id: 'm1', role: 'assistant', parts, metadata: { status: 'complete' } };
}

describe('extractAssistantSummary', () => {
    it('joins text parts and collapses whitespace', () => {
        const message = assistant([
            { type: 'text', text: 'Hello   there.\n\n' },
            { type: 'text', text: 'How can I help?' },
        ]);

        expect(extractAssistantSummary(message, 'en')).toBe('Hello there. How can I help?');
    });

    it('leaves an OpenUI program out and keeps the prose around it', () => {
        const message = assistant([
            {
                type: 'text',
                text: [
                    'From today:',
                    '',
                    '```openui-lang',
                    'root = Box([t, c], "center")',
                    't = Title("78 天", "2xl")',
                    'c = Caption("约 2 个月 17 天")',
                    '```',
                    '',
                    'That is the countdown.',
                ].join('\n'),
            },
        ]);

        expect(extractAssistantSummary(message, 'en')).toBe('From today: That is the countdown.');
    });

    it('strips markdown so toast previews stay plain text', () => {
        const message = assistant([
            {
                type: 'text',
                text: '**mask 图片** is a *bold* [link](https://example.com) with `code`.',
            },
        ]);

        expect(extractAssistantSummary(message, 'en')).toBe('mask 图片 is a bold link with code.');
    });

    describe('underscores', () => {
        const summarize = (text: string) => extractAssistantSummary(assistant([{ type: 'text', text }]), 'en');

        it('keeps underscores inside words', () => {
            expect(summarize('Call foo_bar_baz with MAX_SUPPLY_CAP.')).toBe('Call foo_bar_baz with MAX_SUPPLY_CAP.');
            expect(summarize('Read foo__bar__baz now.')).toBe('Read foo__bar__baz now.');
        });

        it('keeps underscores in a bare url', () => {
            expect(summarize('See https://example.com/a_b_c/d_e today.')).toBe(
                'See https://example.com/a_b_c/d_e today.',
            );
        });

        it('keeps leading underscores that close nothing', () => {
            expect(summarize('Both _private and _other stay.')).toBe('Both _private and _other stay.');
        });

        it('still strips underscore emphasis', () => {
            expect(summarize('An _em_ and __strong__ word (_here_).')).toBe('An em and strong word (here).');
            expect(summarize('中文 _强调_ 文字')).toBe('中文 强调 文字');
        });

        it('still strips asterisk emphasis around snake_case', () => {
            expect(summarize('**foo_bar_baz** and *a_b_c*')).toBe('foo_bar_baz and a_b_c');
        });
    });

    describe('block markdown', () => {
        const summarize = (text: string) => extractAssistantSummary(assistant([{ type: 'text', text }]), 'en');

        it('flattens a table into its cell text', () => {
            expect(summarize('| 代币 | 价格 |\n|---|---:|\n| ETH | $3,512 |\n| BTC | **$98,000** |\n\n以上。')).toBe(
                '代币 价格 ETH $3,512 BTC $98,000 以上。',
            );
        });

        it('flattens a table without outer pipes', () => {
            expect(summarize('a | b\n--- | ---\n1 | 2')).toBe('a b 1 2');
        });

        it('keeps escaped pipes as cell text', () => {
            expect(summarize('| a |\n|---|\n| x \\| y |')).toBe('a x | y');
        });

        it('leaves pipes in ordinary text alone', () => {
            expect(summarize('Use a | b here.\n\nNext | line.')).toBe('Use a | b here. Next | line.');
        });

        it('drops footnote markers and definitions', () => {
            expect(summarize('Up[^1] and on[^note].\n\n[^1]: CoinGecko\n[^note]: Binance\n    more')).toBe(
                'Up and on.',
            );
        });

        it('keeps numbered citations, which are plain text', () => {
            expect(summarize('Up[1] today.')).toBe('Up[1] today.');
        });

        it('drops thematic breaks', () => {
            expect(summarize('one\n\n---\n\ntwo\n\n***\n\nthree')).toBe('one two three');
        });

        it('drops strikethrough markers', () => {
            expect(summarize('Price ~~old~~ new')).toBe('Price old new');
        });

        it('drops task list boxes', () => {
            expect(summarize('- [x] done\n- [ ] todo\n1. [X] first')).toBe('done todo first');
        });

        it('keeps a link that starts a list item', () => {
            expect(summarize('- [docs](https://example.com) here')).toBe('docs here');
        });

        it('drops code fences and their language', () => {
            expect(summarize('Example:\n\n```ts\nconst a = 1;\n```\n\nEnd')).toBe('Example: const a = 1; End');
            expect(summarize('~~~\nplain\n~~~')).toBe('plain');
        });

        it('keeps triple-backtick inline code', () => {
            expect(summarize('```inline``` code')).toBe('inline code');
        });
    });

    describe('inline tags', () => {
        const INSTANT = '2026-11-09T03:07:00Z';
        const summarize = (text: string, locale = 'en') =>
            extractAssistantSummary(assistant([{ type: 'text', text }]), locale);
        const local = (locale = 'en') => formatLocalTime(new Date(INSTANT), locale);

        it('shows a time tag as the local time of the chat body', () => {
            expect(summarize(`Posted at <time datetime="${INSTANT}">03:07 UTC</time> today.`)).toBe(
                `Posted at ${local()} today.`,
            );
        });

        it('formats the time in the given locale', () => {
            expect(summarize(`<time datetime="${INSTANT}">03:07 UTC</time>`, 'zh-Hant')).toBe(local('zh-Hant'));
        });

        it('ignores markdown inside a time tag', () => {
            expect(summarize(`<time datetime="${INSTANT}">**03:07** UTC</time>`)).toBe(local());
        });

        it('keeps the written text when the time does not parse', () => {
            expect(summarize('At <time datetime="not a date">**03:07** UTC</time>.')).toBe('At 03:07 UTC.');
        });

        it('keeps the text of an unclosed time tag', () => {
            expect(summarize(`At <time datetime="${INSTANT}">03:07 UTC`)).toBe('At 03:07 UTC');
        });

        it('keeps the USD text of a price tag', () => {
            expect(summarize('Costs <data value="1234.56">$1,234.56</data> now.')).toBe('Costs $1,234.56 now.');
        });

        it('leaves other angle brackets alone', () => {
            expect(summarize('a<b and <div> stay')).toBe('a<b and <div> stay');
        });

        it('clamps after resolving, so a tag is never cut in half', () => {
            const summary = summarize(`${'a'.repeat(130)} <time datetime="${INSTANT}">03:07 UTC</time>`);

            expect(summary).toHaveLength(141);
            expect(summary).not.toContain('<');
        });
    });

    it('ignores non-text parts', () => {
        const message = assistant([
            { type: 'step-start' },
            { type: 'text', text: 'Done.' },
            { type: 'file', mediaType: 'image/png', url: 'blob:x' },
        ]);

        expect(extractAssistantSummary(message, 'en')).toBe('Done.');
    });

    it('clamps long output and appends an ellipsis', () => {
        const long = 'a'.repeat(200);
        const summary = extractAssistantSummary(assistant([{ type: 'text', text: long }]), 'en');

        expect(summary).toHaveLength(141);
        expect(summary.endsWith('…')).toBe(true);
    });

    it('returns an empty string for tool-only or user messages', () => {
        expect(extractAssistantSummary(assistant([{ type: 'step-start' }]), 'en')).toBe('');
        expect(extractAssistantSummary({ id: 'u1', role: 'user', parts: [{ type: 'text', text: 'hi' }] }, 'en')).toBe(
            '',
        );
        expect(extractAssistantSummary(undefined, 'en')).toBe('');
    });
});

describe('shouldNotifyOnTurnEnd', () => {
    it('fires only on an armed busy→idle transition', () => {
        expect(shouldNotifyOnTurnEnd(true, true, false)).toBe(true);
        expect(shouldNotifyOnTurnEnd(false, true, false)).toBe(false);
        expect(shouldNotifyOnTurnEnd(true, false, false)).toBe(false);
        expect(shouldNotifyOnTurnEnd(true, true, true)).toBe(false);
    });
});

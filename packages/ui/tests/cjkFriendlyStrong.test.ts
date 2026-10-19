import remarkGfm from 'remark-gfm';
import remarkParse from 'remark-parse';
import { unified } from 'unified';
import { describe, expect, it } from 'vitest';

import { cjkFriendlyStrong, remarkCjkFriendlyStrong } from '#/cjkFriendlyStrong.js';

interface MdNode {
    type?: string;
    value?: string;
    children?: MdNode[];
}

function plain(node: MdNode): string {
    if (typeof node.value === 'string') return node.value;
    return (node.children ?? []).map(plain).join('');
}

function textsOfType(node: MdNode, type: string): string[] {
    const own = node.type === type ? [plain(node)] : [];
    return own.concat((node.children ?? []).flatMap((child) => textsOfType(child, type)));
}

function parse(source: string): MdNode {
    return unified().use(remarkParse).use(remarkGfm).use(remarkCjkFriendlyStrong).parse(source);
}

describe('remarkCjkFriendlyStrong', () => {
    it('closes punctuation-terminated strong emphasis before adjacent CJK text', () => {
        const cases = [
            ['**注意：**内容', '注意：'],
            ['**Notice:**内容', 'Notice:'],
            ['**事件中间件（waterfall）**实现', '事件中间件（waterfall）'],
            ['**事件中间件(waterfall)**实现', '事件中间件(waterfall)'],
            ['**句号。**后续', '句号。'],
            ['**Period.**后续', 'Period.'],
            ['**提醒！**继续', '提醒！'],
            ['**Warning!**继续', 'Warning!'],
            ['**不是最初创建者。**Lens 是', '不是最初创建者。'],
            ['**结论：**Lens', '结论：'],
            ['**（注）**Lens', '（注）'],
        ] as const;
        const source = cases.map(([markdown]) => markdown).join('\n\n');
        expect(textsOfType(parse(source), 'strong')).toEqual(cases.map(([, strong]) => strong));
    });

    it('keeps the CJK strong extension out of escaped, code, and ASCII contexts', () => {
        const source = [
            String.raw`\**注意：**内容`,
            '`**注意：**内容`',
            '**Notice:**text',
            '*提醒！*继续',
            '```md',
            '**注意：**内容',
            '```',
            '**普通**内容',
            '*普通*内容',
        ].join('\n\n');
        const tree = parse(source);
        expect(textsOfType(tree, 'strong')).toEqual(['普通']);
        expect(textsOfType(tree, 'emphasis')).toEqual(['普通']);
        expect(textsOfType(tree, 'inlineCode')).toContain('**注意：**内容');
    });

    it('exposes the CJK strong syntax as a micromark extension needing CommonMark attention markers', () => {
        const extension = cjkFriendlyStrong();
        expect(cjkFriendlyStrong()).toBe(extension);
        const construct = extension.text?.[42];
        const tokenizer = Array.isArray(construct) ? construct[0]?.tokenize : construct?.tokenize;
        expect(tokenizer).toBeTypeOf('function');
        expect(() =>
            tokenizer?.call(
                {
                    parser: { constructs: { attentionMarkers: {} } },
                    previous: null,
                } as never,
                {} as never,
                () => undefined,
                () => undefined,
            ),
        ).toThrow('micromark CommonMark attention markers are unavailable');
    });
});

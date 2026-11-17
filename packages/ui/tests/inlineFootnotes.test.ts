import { describe, expect, it } from 'vitest';

import { rewriteInlineFootnotes } from '#/inlineFootnotes.js';

describe('rewriteInlineFootnotes', () => {
    it('turns a Pandoc inline note into a GFM footnote', () => {
        expect(rewriteInlineFootnotes('紫外线为中等。^[来源：中国天气网温州页]')).toBe(
            '紫外线为中等。[^inline-1]\n\n[^inline-1]: 来源：中国天气网温州页\n',
        );
    });

    it('percent-encodes spaces inside a link destination', () => {
        expect(
            rewriteInlineFootnotes(
                '| 3 | [Deca Labs](https://www.rootdata.com/Projects/detail/Deca Labs?k=MjYzMjU=) | Agents |',
            ),
        ).toBe('| 3 | [Deca Labs](https://www.rootdata.com/Projects/detail/Deca%20Labs?k=MjYzMjU=) | Agents |');
        expect(rewriteInlineFootnotes('[Kite](https://a.example/Kite AI Labs)')).toBe(
            '[Kite](https://a.example/Kite%20AI%20Labs)',
        );
    });

    it('leaves link titles, encoded links and fenced code alone', () => {
        const source =
            '[a](https://a.example/x "Title") [b](https://a.example/B%20C)\n\n```\n[c](https://a.example/c d)\n```\n';
        expect(rewriteInlineFootnotes(source)).toBe(source);
    });

    it('does not treat GFM [^id] refs as inline notes', () => {
        const source = '指数 4 级。[^uvcn]\n\n[^uvcn]: weathercn.com\n';
        expect(rewriteInlineFootnotes(source)).toBe(source);
    });

    it('leaves fenced code and escaped carets alone', () => {
        const source = 'Prose ^[visible]\n\n```\n^[code]\n```\n\n\\^[escaped]\n';
        expect(rewriteInlineFootnotes(source)).toBe(
            'Prose [^inline-1]\n\n```\n^[code]\n```\n\n\\^[escaped]\n\n[^inline-1]: visible\n',
        );
    });

    it('skips ids that already exist in the document', () => {
        expect(rewriteInlineFootnotes('A [^inline-1] and ^[extra]\n\n[^inline-1]: first\n')).toBe(
            'A [^inline-1] and [^inline-2]\n\n[^inline-1]: first\n\n[^inline-2]: extra\n',
        );
    });

    it('strips a caret left in front of a markdown link or bare url', () => {
        expect(
            rewriteInlineFootnotes('可能随时修改" ^ [aqicn.org/city/wenzhou](https://aqicn.org/city/wenzhou/cn/)'),
        ).toBe('可能随时修改" [aqicn.org/city/wenzhou](https://aqicn.org/city/wenzhou/cn/)');
        expect(rewriteInlineFootnotes('见数据 ^ https://aqicn.org/city/wenzhou/cn/')).toBe(
            '见数据 https://aqicn.org/city/wenzhou/cn/',
        );
        const wrapped = '等级"优" ^[温州空气污染：实时PM2.5空气质量指数（AQI）](https://aqicn.org/city/wenzhou/cn/)]';
        expect(rewriteInlineFootnotes(wrapped)).toBe(
            '等级"优" [温州空气污染：实时PM2.5空气质量指数（AQI）](https://aqicn.org/city/wenzhou/cn/)',
        );
    });

    it('turns a bracketed 来源 note that wraps a markdown link into a GFM footnote', () => {
        const closed =
            '等级"优" [来源：aqicn.org 温州实时空气质量页，更新时间星期二17:00 — [aqicn.org/city/wenzhou](https://aqicn.org/city/wenzhou/cn/)]';
        const open =
            '等级"优" [来源：aqicn.org 温州实时空气质量页，页面明确写明"温州整体空气质量指数为25"，更新时间星期二17:00 — [aqicn.org/city/wenzhou](https://aqicn.org/city/wenzhou/cn/)';
        expect(rewriteInlineFootnotes(closed)).toBe(
            '等级"优" [^inline-1]\n\n[^inline-1]: 来源：aqicn.org 温州实时空气质量页，更新时间星期二17:00 — [aqicn.org/city/wenzhou](https://aqicn.org/city/wenzhou/cn/)\n',
        );
        expect(rewriteInlineFootnotes(open)).toBe(
            '等级"优" [^inline-1]\n\n[^inline-1]: 来源：aqicn.org 温州实时空气质量页，页面明确写明"温州整体空气质量指数为25"，更新时间星期二17:00 — [aqicn.org/city/wenzhou](https://aqicn.org/city/wenzhou/cn/)\n',
        );
    });

    it('does not rewrite [来源：label](url) markdown links', () => {
        const source = '见 [来源：aqicn](https://aqicn.org/city/wenzhou/cn/)';
        expect(rewriteInlineFootnotes(source)).toBe(source);
    });
});

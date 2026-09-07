import { parseMarkdown } from '@dimensiondev/markup';
import { describe, expect, it } from 'vitest';

import { applyArticleParagraphRules } from '#/helpers/articleParagraphRules.js';

const run = (md: string) => applyArticleParagraphRules(parseMarkdown(md, { hardBreaks: true }));

describe('applyArticleParagraphRules', () => {
    it('promotes a standalone-bold paragraph to an h2', () => {
        const { blocks } = run('**Team**\n\nsome body text');
        expect(blocks[0]).toMatchObject({ type: 'heading', level: 2 });
        expect(JSON.stringify(blocks[0])).toContain('"strong"');
        expect(blocks[1]).toMatchObject({ type: 'paragraph' });
    });

    it('promotes an italic-wrapped standalone bold too', () => {
        const { blocks } = run('*__Section__*');
        expect(blocks[0]).toMatchObject({ type: 'heading', level: 2 });
    });

    it('leaves a bold-plus-text paragraph as a paragraph', () => {
        const { blocks } = run('**Lead:** and the rest of the sentence');
        expect(blocks[0]).toMatchObject({ type: 'paragraph' });
    });

    it('drops a paragraph that is only whitespace / breaks', () => {
        // a hard-break-only paragraph
        const { blocks } = run('first\n\n&nbsp;\n\nlast');
        const paragraphs = blocks.filter((b) => b.type === 'paragraph');
        expect(paragraphs).toHaveLength(2);
    });

    it('recurses into blockquotes and list items', () => {
        const { blocks } = run('> **Quote heading**\n\n- **Item heading**');
        expect(JSON.stringify(blocks)).toContain('"heading"');
    });

    it('leaves non-paragraph blocks untouched', () => {
        const { blocks } = run('# Real heading\n\n- a\n- b');
        expect(blocks[0]).toMatchObject({ type: 'heading', level: 1 });
        expect(blocks[1]).toMatchObject({ type: 'list' });
    });
});

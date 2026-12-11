import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { carouselCards, quoteText, tagGroupTags, visibleTagCount } from '#/openui/layoutEditorial.js';
import { OpenUiBlock } from '#/openui/OpenUiBlock.js';

function render(program: string): string {
    return renderToStaticMarkup(createElement(OpenUiBlock, { program, streaming: false, precedingPrograms: [] }));
}

describe('layout editorial helpers', () => {
    it('trims a quote and cuts it at 400 characters', () => {
        expect(quoteText('  Hello  ')).toBe('Hello');
        expect(quoteText(3)).toBe('');
        const long = quoteText('a'.repeat(500));
        expect(long).toHaveLength(401);
        expect(long.endsWith('…')).toBe(true);
    });

    it('keeps labelled, unique tags, at most twenty', () => {
        expect(
            tagGroupTags([
                { label: ' DeFi ' },
                { label: 'DeFi' },
                { label: '' },
                null,
                { label: 'L2', tone: 'success' },
            ]),
        ).toEqual([{ label: 'DeFi' }, { label: 'L2', tone: 'success' }]);
        expect(tagGroupTags(Array.from({ length: 25 }, (_, index) => ({ label: `t${index}` })))).toHaveLength(20);
        expect(tagGroupTags(null)).toEqual([]);
    });

    it('reads how many tags show before folding', () => {
        expect(visibleTagCount(3)).toBe(3);
        expect(visibleTagCount(0)).toBe(6);
        expect(visibleTagCount(2.5)).toBe(6);
        expect(visibleTagCount(null)).toBe(6);
    });

    it('keeps only the Card nodes of a Carousel, at most eight', () => {
        const card = { type: 'element', typeName: 'Card' };
        expect(carouselCards([card, { type: 'element', typeName: 'TokenCard' }, 'x', null])).toEqual([card]);
        expect(carouselCards(Array.from({ length: 10 }, () => card))).toHaveLength(8);
        expect(carouselCards(undefined)).toEqual([]);
    });
});

describe('OpenUI layout editorial nodes', () => {
    it('draws a Quote with a linked source and its time', () => {
        const html = render(
            'root = Box([q])\nq = Quote("Rates stay higher for longer.", "Fed minutes", "Dec 10, 2026", "https://www.federalreserve.gov/minutes")',
        );
        expect(html).toContain('<blockquote');
        expect(html).toContain('Rates stay higher for longer.');
        expect(html).toContain('href="https://www.federalreserve.gov/minutes"');
        expect(html).toContain('Dec 10, 2026');
    });

    it('names a Quote by its hostname without a source, and drops a non-https link', () => {
        expect(render('root = Box([q])\nq = Quote("Hi", null, null, "https://example.com/a")')).toContain(
            '>example.com<',
        );
        const html = render('root = Box([q])\nq = Quote("Hi", "Alice", null, "javascript:alert(1)")');
        expect(html).not.toContain('<a');
        expect(html).toContain('<cite');
    });

    it('folds tags past max behind a +N button', () => {
        const tags = Array.from({ length: 9 }, (_, index) => `{label: "t${index}"}`).join(', ');
        const html = render(`root = Box([g])\ng = TagGroup([${tags}], 4)`);
        expect(html.match(/title="t\d"/g)?.length).toBe(4);
        expect(html).toContain('+5');
        // One extra tag shows instead of a button.
        const nearly = render(
            'root = Box([g])\ng = TagGroup([{label: "a"}, {label: "b"}, {label: "c", tone: "danger"}], 2)',
        );
        expect(nearly).not.toContain('<button');
        expect(nearly).toContain('text-danger');
    });

    it('lays out Carousel cards in a scrolling region', () => {
        const html = render(
            'root = Box([c])\nc = Carousel([a, b, d])\na = Card([Title("A")])\nb = Card([Title("B")])\nd = Card([Title("D")])',
        );
        expect(html).toContain('role="region"');
        expect(html).toContain('snap-x');
        expect(html.match(/data-openui-card/g)?.length).toBe(3);
    });
});

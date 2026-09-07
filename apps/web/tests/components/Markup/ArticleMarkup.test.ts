/// @vitest-environment jsdom

import { ArticleMarkup } from '@dimensiondev/ui/ArticleMarkup';
import { cleanup, render } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, describe, expect, test } from 'vitest';

afterEach(cleanup);

describe('ArticleMarkup (@dimensiondev/ui core)', () => {
    test('promotes a standalone-bold paragraph to an h2', () => {
        const { container } = render(createElement(ArticleMarkup, null, '**Team**\n\nsome body text'));

        expect(container.querySelector('h2')?.textContent).toBe('Team');
        expect(container.querySelector('p')?.textContent).toBe('some body text');
    });

    test('drops blank paragraphs', () => {
        const { container } = render(createElement(ArticleMarkup, null, 'first\n\n \n\nsecond'));

        const paragraphs = [...container.querySelectorAll('p')].map((p) => p.textContent);
        expect(paragraphs).toEqual(['first', 'second']);
    });

    test('renders links as new-tab anchors', () => {
        const { container } = render(createElement(ArticleMarkup, null, '[docs](https://example.com/guide)'));

        const link = container.querySelector('a');
        expect(link?.getAttribute('href')).toBe('https://example.com/guide');
        expect(link?.getAttribute('target')).toBe('_blank');
        expect(link?.getAttribute('rel')).toContain('noreferrer');
    });

    test('strips tables (not in the keep list) to plain text', () => {
        const source = '| a | b |\n| - | - |\n| 1 | 2 |';
        const { container } = render(createElement(ArticleMarkup, null, source));

        expect(container.querySelector('table')).toBeNull();
    });

    test('unescapes Mirror-style \\*\\* before parsing', () => {
        const { container } = render(createElement(ArticleMarkup, null, 'a \\*\\*bold\\*\\* word'));

        expect(container.querySelector('strong')?.textContent).toBe('bold');
    });

    test('returns nothing for empty children', () => {
        const { container } = render(createElement(ArticleMarkup, null, ''));
        expect(container.innerHTML).toBe('');
    });
});

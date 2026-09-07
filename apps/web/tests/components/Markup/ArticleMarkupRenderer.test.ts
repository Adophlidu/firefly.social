/// @vitest-environment jsdom

import { cleanup, render } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, describe, expect, test } from 'vitest';

import { ArticleMarkup } from '#/components/Markup/ArticleMarkup.js';

afterEach(cleanup);

// Link-free bodies so the injected confirm-leaving Link (react-query) never mounts.
describe('ArticleMarkup (MarkupRenderer wrapper)', () => {
    test('promotes a standalone-bold paragraph to an h2 and drops the blank one', () => {
        const { container } = render(createElement(ArticleMarkup, null, '**Section**\n\n&nbsp;\n\nbody copy'));
        expect(container.querySelector('h2')?.textContent).toBe('Section');
        const paragraphs = [...container.querySelectorAll('p')].map((p) => p.textContent);
        expect(paragraphs).toEqual(['body copy']);
    });

    test('drops tables and fenced code (the article keep-list)', () => {
        const source = '| a | b |\n| - | - |\n| 1 | 2 |\n\n```\ncode\n```\n\nkept text';
        const { container } = render(createElement(ArticleMarkup, null, source));
        expect(container.querySelector('table')).toBeNull();
        expect(container.querySelector('pre')).toBeNull();
        expect(container.textContent).toContain('kept text');
    });

    test('unescapes Mirror-style \\*\\*', () => {
        const { container } = render(createElement(ArticleMarkup, null, 'a \\*\\*bold\\*\\* word'));
        expect(container.querySelector('strong')?.textContent).toBe('bold');
    });

    test('renders nothing for empty children', () => {
        const { container } = render(createElement(ArticleMarkup, { children: '' }));
        expect(container.innerHTML).toBe('');
    });

    test('drops images when disableImage is set', () => {
        const { container } = render(
            createElement(ArticleMarkup, { disableImage: true }, 'before ![x](https://img.example/x.png) after'),
        );
        expect(container.querySelector('img')).toBeNull();
        expect(container.textContent).toContain('before');
    });
});

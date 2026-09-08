/// @vitest-environment jsdom

import { cleanup, render } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, describe, expect, test, vi } from 'vitest';

import { PredictionDescription } from '#/components/Prediction/PredictionDescription.js';

// ExternalLink pulls the confirm-leaving Link (react-query + modal graph); stub it
// to a plain anchor so the test only exercises PredictionDescription's own logic.
vi.mock('#/components/Markup/MarkupLink/ExternalLink.js', () => ({
    ExternalLink: ({ title }: { title: string }) => createElement('a', { href: title }, title),
}));

afterEach(cleanup);

describe('PredictionDescription', () => {
    test('strips block markdown, keeps bold, disables italic', () => {
        const { container } = render(
            createElement(
                PredictionDescription,
                null,
                '# Rules\n\nresolves **YES** if *maybe* true\n\n- a bullet point',
            ),
        );
        expect(container.querySelector('h1')).toBeNull();
        expect(container.querySelector('ul')).toBeNull();
        expect(container.querySelector('strong')?.textContent).toBe('YES');
        expect(container.querySelector('em')).toBeNull();
        expect(container.textContent).toContain('_maybe_');
        expect(container.textContent).not.toContain('a bullet point');
    });

    test('linkifies a bare URL as an external link', () => {
        const { container } = render(
            createElement(PredictionDescription, null, 'see https://example.com/terms for details'),
        );
        const anchor = container.querySelector('a');
        expect(anchor).not.toBeNull();
        expect(anchor?.getAttribute('href')).toContain('example.com/terms');
    });

    test('a single newline becomes a line break', () => {
        const { container } = render(createElement(PredictionDescription, null, 'line one\nline two'));
        expect(container.querySelectorAll('br')).toHaveLength(1);
    });

    test('renders nothing for empty content', () => {
        const { container } = render(createElement(PredictionDescription, { children: '  ' }));
        expect(container.innerHTML).toBe('');
    });
});

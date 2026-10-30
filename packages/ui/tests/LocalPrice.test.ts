import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { createElement, type ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { LocalPrice, MarkdownPrice } from '#/LocalPrice.js';

i18n.load('en', {});
i18n.activate('en');

const render = (element: ReactElement) => renderToStaticMarkup(createElement(I18nProvider, { i18n }, element));

describe('LocalPrice', () => {
    it('renders USD on the server', () => {
        expect(render(createElement(LocalPrice, { usd: 3512.4 }))).toBe('$3,512.40');
        expect(render(createElement(LocalPrice, { usd: 1_234_567, compact: true }))).toBe('$1.23M');
    });
});

describe('MarkdownPrice', () => {
    it('keeps the agent text and drops the markdown node on the server', () => {
        const html = render(
            createElement(
                MarkdownPrice,
                { value: '3512.4', node: { type: 'element', tagName: 'data', properties: {}, children: [] } },
                '$3,512.40',
            ),
        );
        expect(html).toBe('<data value="3512.4">$3,512.40</data>');
    });
});

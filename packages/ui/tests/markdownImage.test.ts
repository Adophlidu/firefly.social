import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { Markdown } from '#/Markdown.js';

i18n.load('en', {});
i18n.activate('en');

function render(source: string) {
    return renderToStaticMarkup(createElement(I18nProvider, { i18n }, createElement(Markdown, null, source)));
}

describe('Markdown images', () => {
    it('never loads a remote image without a click', () => {
        const html = render('![chart](https://attacker.example/x.png?q=secret)');

        expect(html).not.toContain('<img');
        expect(html).toContain('href="https://attacker.example/x.png?q=secret"');
        expect(html).toContain('>chart</a>');
    });

    it('labels an image without alt text with its host', () => {
        expect(render('![](https://www.example.com/a.png)')).toContain('>example.com</a>');
    });

    it('keeps non-http images inert', () => {
        const html = render('![alt](javascript:alert(1))');

        expect(html).not.toContain('<img');
        expect(html).not.toContain('javascript:');
    });
});

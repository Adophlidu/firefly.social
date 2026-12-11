import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, test } from 'vitest';

import { UnderlineTab, UnderlineTabs } from '#/UnderlineTabs.js';

describe('UnderlineTabs', () => {
    test('keeps edge tabs visible under scroll arrows instead of hiding them with data-clipped', () => {
        const html = renderToStaticMarkup(
            createElement(
                UnderlineTabs,
                { size: 'md', sticky: false },
                createElement(UnderlineTab, { active: false }, 'Trending'),
                createElement(UnderlineTab, { active: true }, 'Sports'),
                createElement(UnderlineTab, { active: false }, 'Politics'),
            ),
        );

        expect(html).not.toContain('data-clipped');
        expect(html).toContain('Trending');
        expect(html).toContain('Sports');
        expect(html).toContain('Politics');
        expect(html).toContain('scroll-px-14');
    });
});

import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, test } from 'vitest';

import { MenuListItem } from '#/MenuListItem.js';

describe('MenuListItem', () => {
    test('renders the title, secondary line and trailing action', () => {
        const html = renderToStaticMarkup(
            createElement(MenuListItem, {
                icon: createElement('img', { alt: 'Ethereum' }),
                title: 'Ethereum',
                description: '0x4f2b...ed87',
                trailing: createElement('button', { type: 'button' }, 'Copy'),
            }),
        );

        expect(html).toContain('alt="Ethereum"');
        expect(html).toContain('>Ethereum</div>');
        expect(html).toMatch(/title="0x4f2b\.\.\.ed87"/);
        expect(html).toMatch(/<div class="[^"]*text-second[^"]*"[^>]*>0x4f2b\.\.\.ed87<\/div>/);
        expect(html).toContain('<button type="button">Copy</button>');
    });

    test('exposes wrapped description text on the native title tooltip', () => {
        const html = renderToStaticMarkup(
            createElement(MenuListItem, {
                title: 'Minimal',
                description: createElement('span', null, 'Show only the reply, with an indicator while it works'),
            }),
        );

        expect(html).toMatch(/title="Show only the reply, with an indicator while it works"/);
    });

    test('drops the secondary line when there is no description', () => {
        const html = renderToStaticMarkup(createElement(MenuListItem, { title: 'Edit' }));

        expect(html).toContain('>Edit</div>');
        expect(html).not.toContain('text-second');
    });

    test('forwards props and merges the class name onto the row', () => {
        const html = renderToStaticMarkup(
            createElement(MenuListItem, { title: 'Edit', role: 'menuitem', className: 'px-4' }),
        );

        expect(html).toContain('role="menuitem"');
        expect(html).toMatch(/class="[^"]*\bpx-4\b/);
        expect(html).not.toMatch(/class="[^"]*\bpx-3\b/);
    });
});

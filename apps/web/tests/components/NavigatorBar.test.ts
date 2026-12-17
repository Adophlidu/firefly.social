import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

vi.mock('@dimensiondev/hooks/useMediaQuery', () => ({
    useIsMedium: () => false,
}));

vi.mock('#/components/NavigatorBar/NavigatorBarForMobile.js', () => ({
    NavigatorBarForMobile: () => createElement('header', null, 'mobile-nav'),
}));

import { NavigatorBar } from '#/components/NavigatorBar/index.js';

describe('NavigatorBar', () => {
    it('reserves the 54px opaque mobile header slot before hydration', () => {
        const html = renderToStaticMarkup(createElement(NavigatorBar));

        expect(html).not.toContain('mobile-nav');
        expect(html).toContain('aria-hidden="true"');
        expect(html).toContain('h-[54px]');
        expect(html).toContain('bg-primaryBottom');
        expect(html).toContain('md:hidden');
    });
});

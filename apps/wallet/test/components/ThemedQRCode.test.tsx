import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { ThemedQRCode } from '#/components/ThemedQRCode.js';

describe('ThemedQRCode', () => {
    it('leaves its colors to CSS so the tile can follow the theme', () => {
        const html = renderToStaticMarkup(<ThemedQRCode value="0xabc" size={240} />);

        expect(html).toContain('fill="transparent"');
        expect(html).toContain('fill="currentColor"');
        expect(html).toContain('dark:text-white');
        expect(html).not.toContain('#FFFFFF');
        expect(html).not.toContain('#000000');
    });
});

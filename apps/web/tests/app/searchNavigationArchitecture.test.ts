import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { describe, expect, it } from 'vitest';

describe('Search navigation architecture', () => {
    it('keeps the search subnav sticky outside ContentHeader', () => {
        const layout = readFileSync(resolve(process.cwd(), 'src/app/[locale]/(normal)/(search)/layout.tsx'), 'utf8');

        expect(layout).toContain('{subnav}');
        expect(layout).not.toMatch(/<ContentHeader>[\s\S]*\{subnav\}[\s\S]*<\/ContentHeader>/);
        expect(layout).toMatch(
            /<\/ContentHeader>\s*<div className="sticky top-\[var\(--mobile-header-offset,54px\)\][^"]*md:top-\[57px\]">/,
        );
    });
});

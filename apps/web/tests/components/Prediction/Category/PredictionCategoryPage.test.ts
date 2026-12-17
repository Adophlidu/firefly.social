import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { describe, expect, it } from 'vitest';

describe('PredictionCategoryPage', () => {
    const readSource = () =>
        readFileSync(resolve(process.cwd(), 'src/components/Prediction/Category/PredictionCategoryPage.tsx'), 'utf8');

    it('keeps the path tab while category tab availability is loading', () => {
        const source = readSource();

        expect(source).toMatch(/isTabAvailabilityPending\s*\?\s*tab\b/);
        expect(source).not.toContain('useQueryState');
        expect(source).not.toContain('.withDefault(');
    });

    it('offsets the sticky category nav below the mobile header when expanded', () => {
        const source = readSource();

        expect(source).toMatch(
            /function PredictionCategoryStickyNav[\s\S]*?<div className="sticky top-\[var\(--mobile-header-offset,54px\)\][^"]*md:top-0">/,
        );
    });
});

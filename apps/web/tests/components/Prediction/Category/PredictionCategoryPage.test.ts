import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { describe, expect, it } from 'vitest';

describe('PredictionCategoryPage', () => {
    it('keeps the path tab while category tab availability is loading', () => {
        const source = readFileSync(
            resolve(process.cwd(), 'src/components/Prediction/Category/PredictionCategoryPage.tsx'),
            'utf8',
        );

        expect(source).toMatch(/isTabAvailabilityPending\s*\?\s*tab\b/);
        expect(source).not.toContain('useQueryState');
        expect(source).not.toContain('.withDefault(');
    });
});

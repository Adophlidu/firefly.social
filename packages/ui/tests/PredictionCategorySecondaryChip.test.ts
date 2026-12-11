import { describe, expect, test } from 'vitest';

import { secondaryChipClassName } from '#/PredictionCategorySecondaryChip.js';

describe('secondaryChipClassName', () => {
    test('uses the pill radius and focus-visible ring for both active and inactive states', () => {
        for (const isActive of [false, true]) {
            const classes = secondaryChipClassName(isActive).split(' ');
            expect(classes).toContain('rounded-[20px]');
            expect(classes).not.toContain('rounded');
            expect(classes).toContain('focus:outline-none');
            expect(classes).toContain('focus-visible:ring-2');
            expect(classes).toContain('focus-visible:ring-highlight');
        }
    });
});

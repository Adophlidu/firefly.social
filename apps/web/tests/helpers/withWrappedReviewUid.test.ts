import { describe, expect, it } from 'vitest';

import { withWrappedReviewUid } from '#/helpers/withWrappedReviewUid.js';

describe('withWrappedReviewUid', () => {
    it('copies a display UID onto the wrapped iframe', () => {
        expect(withWrappedReviewUid('/campaigns-iframe/wrapped-2026', 'wrapped-2026', '1703719365')).toBe(
            '/campaigns-iframe/wrapped-2026?sid=1703719365',
        );
    });

    it('leaves other activities and invalid ids unchanged', () => {
        expect(withWrappedReviewUid('/campaigns-iframe/cs2', 'cs2', '1703719365')).toBe('/campaigns-iframe/cs2');
        expect(withWrappedReviewUid('/campaigns-iframe/wrapped-2026', 'wrapped-2026', 'abc')).toBe(
            '/campaigns-iframe/wrapped-2026',
        );
    });
});

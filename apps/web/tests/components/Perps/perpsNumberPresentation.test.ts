import { describe, expect, it } from 'vitest';

import { formatPerpsMarketUsd } from '@/components/Perps/perpsNumberPresentation.js';

describe('formatPerpsMarketUsd', () => {
    it('compacts million and billion values while preserving the exact value', () => {
        expect(formatPerpsMarketUsd('930897388')).toEqual({
            display: '$930.9M',
            exact: '$930,897,388',
        });
        expect(formatPerpsMarketUsd('2248135668')).toEqual({
            display: '$2.25B',
            exact: '$2,248,135,668',
        });
    });

    it('keeps values below one million unabridged', () => {
        expect(formatPerpsMarketUsd('999999')).toEqual({
            display: '$999,999',
            exact: '$999,999',
        });
    });
});

import { describe, expect, it } from 'vitest';

import { resolveSubAccountChipValue } from '#/components/FireflyWallet/subAccountChipValue.js';
import { formatPortfolioUSDCompact } from '#/helpers/formatPortfolioUSD.js';

describe('resolveSubAccountChipValue', () => {
    it('shows the skeleton while any account value loads', () => {
        expect(resolveSubAccountChipValue(true, true, '12.5')).toBeUndefined();
        expect(resolveSubAccountChipValue(true, false, '0')).toBeUndefined();
    });

    it('shows the plus affordance for an account that is not activated or holds nothing', () => {
        expect(resolveSubAccountChipValue(false, false, '0')).toBeNull();
        expect(resolveSubAccountChipValue(false, false, '42')).toBeNull();
    });

    it('shows the compact value of an activated account', () => {
        expect(resolveSubAccountChipValue(false, true, '2600')).toBe(formatPortfolioUSDCompact('2600'));
    });
});

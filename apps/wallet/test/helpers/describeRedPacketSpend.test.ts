import { i18n } from '@lingui/core';
import { parseEther } from 'viem';
import { beforeEach, describe, expect, it } from 'vitest';

import { describeRedPacketSpend } from '#/helpers/evm/describeRedPacketSpend.js';

const oneEther = parseEther('1');
const hex = (amount: bigint) => `0x${amount.toString(16)}`;

describe('describeRedPacketSpend', () => {
    beforeEach(() => i18n.loadAndActivate({ locale: 'en', messages: {} }));

    it('shows the sent value for a native drop whose calldata matches', () => {
        expect(describeRedPacketSpend({ tokenType: 0, totalAmount: oneEther }, hex(oneEther), 'POL')).toEqual({
            amountLabel: '1.00 POL',
        });
    });

    it('shows the sent value and warns when a native drop sends something else', () => {
        const spend = describeRedPacketSpend({ tokenType: 0, totalAmount: oneEther }, hex(parseEther('5')), 'POL');

        expect(spend.amountLabel).toBe('5.00 POL');
        expect(spend.warning).toContain('1.00 POL');
        expect(spend.warning).toContain('5.00 POL');
    });

    it('treats a missing value as zero for a native drop', () => {
        const spend = describeRedPacketSpend({ tokenType: 0, totalAmount: oneEther }, undefined, 'POL');

        expect(spend.amountLabel).toBe('0 POL');
        expect(spend.warning).toBeDefined();
    });

    it('adds nothing for an ERC-20 drop without native value', () => {
        expect(describeRedPacketSpend({ tokenType: 1, totalAmount: 10n }, '0x0', 'POL')).toEqual({});
        expect(describeRedPacketSpend({ tokenType: 1, totalAmount: 10n }, undefined, 'POL')).toEqual({});
    });

    it('shows and warns about native value an ERC-20 drop also sends', () => {
        const spend = describeRedPacketSpend({ tokenType: 1, totalAmount: 10n }, hex(parseEther('2')), 'POL');

        expect(spend.amountLabel).toBeUndefined();
        expect(spend.valueLabel).toBe('2.00 POL');
        expect(spend.warning).toContain('2.00 POL');
    });
});

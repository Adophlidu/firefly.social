import { describe, expect, it } from 'vitest';

import { getPerpsAccountModeRequirement } from '#/components/Perps/perpsAccountMode.js';

describe('getPerpsAccountModeRequirement', () => {
    it('allows unified accounts', () => {
        expect(getPerpsAccountModeRequirement('UNIFIED_ACCOUNT', true)).toBe('allowed');
    });

    it('automatically switches funded default accounts', () => {
        expect(getPerpsAccountModeRequirement('DEFAULT', true)).toBe('auto-switch');
    });

    it('requires funding before switching an unused default account', () => {
        expect(getPerpsAccountModeRequirement('DEFAULT', false)).toBe('needs-funding');
    });

    it.each(['DISABLED', 'PORTFOLIO_MARGIN', 'DEX_ABSTRACTION'] as const)(
        'requires confirmation before switching %s accounts',
        (mode) => {
            expect(getPerpsAccountModeRequirement(mode, true)).toBe('needs-confirmation');
        },
    );

    it('waits for the account mode query', () => {
        expect(getPerpsAccountModeRequirement(undefined, false)).toBe('loading');
    });
});

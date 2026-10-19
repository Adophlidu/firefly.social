import { describe, expect, it } from 'vitest';

import {
    getPerpsAccountModeRequirement,
    isAwaitingFreshPerpsState,
    needsPerpsBalances,
} from '#/components/Perps/perpsAccountMode.js';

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

describe('needsPerpsBalances', () => {
    it('waits on balances only for default accounts', () => {
        expect(needsPerpsBalances('DEFAULT')).toBe(true);
        for (const mode of ['UNIFIED_ACCOUNT', 'DISABLED', 'PORTFOLIO_MARGIN', 'DEX_ABSTRACTION', undefined] as const) {
            expect(needsPerpsBalances(mode)).toBe(false);
        }
    });
});

describe('isAwaitingFreshPerpsState', () => {
    const staleUnrefreshed = { isStale: true, isFetchedAfterMount: false };

    it('waits when a blocking state comes from a stale cache entry not yet refreshed', () => {
        expect(isAwaitingFreshPerpsState(true, staleUnrefreshed)).toBe(true);
    });

    it('shows a passing cached state right away', () => {
        expect(isAwaitingFreshPerpsState(false, staleUnrefreshed)).toBe(false);
    });

    it('trusts fresh data and anything fetched since the guard mounted', () => {
        expect(isAwaitingFreshPerpsState(true, { isStale: false, isFetchedAfterMount: false })).toBe(false);
        // Covers the 3 s balance polling on default accounts: no loader after the first refresh.
        expect(isAwaitingFreshPerpsState(true, { isStale: true, isFetchedAfterMount: true })).toBe(false);
    });
});

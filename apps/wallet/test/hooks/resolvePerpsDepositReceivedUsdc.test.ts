import { describe, expect, it, vi } from 'vitest';

import { resolvePerpsDepositReceivedUsdc } from '#/hooks/perps/usePerpsDepositToken.js';

vi.mock('#/hooks/swap/useSwapTokenDetail.js', () => ({ useSwapTokenDetail: vi.fn() }));
vi.mock('#/hooks/useCachedWalletAddresses.js', () => ({ useEmbeddedWalletAddresses: vi.fn() }));
vi.mock('#/hooks/useTokenBalance.js', () => ({ useTokenBalance: vi.fn() }));
vi.mock('#/store/swapEndpoint.js', () => ({ getSwapEndpoint: vi.fn() }));

describe('resolvePerpsDepositReceivedUsdc', () => {
    it('is the USDC sent for an Arbitrum USDC deposit, not the typed USD value', () => {
        expect(resolvePerpsDepositReceivedUsdc({ isSameToken: true, amount: '4.996302' })).toBe('4.996302');
    });

    it('is the quoted output for a swap', () => {
        expect(resolvePerpsDepositReceivedUsdc({ isSameToken: false, amount: '0.003', quotedAmount: '7.5' })).toBe(
            '7.5',
        );
    });

    it('is zero until the swap is quoted', () => {
        expect(resolvePerpsDepositReceivedUsdc({ isSameToken: false, amount: '0.003' })).toBe('0');
    });
});

import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { InvalidPolymarketAccountError } from '#/constants/error.js';

const state = vi.hoisted(() => ({
    addresses: {} as Record<string, unknown>,
    tokens: {} as Record<string, unknown>,
    account: {} as Record<string, unknown>,
    predictions: {} as Record<string, unknown>,
    perps: {} as Record<string, unknown>,
}));

vi.mock('@dimensiondev/envs/wallet', () => ({
    envs: { external: { NEXT_PUBLIC_PERPS_FEATURES: 'enabled' } },
}));
vi.mock('@dimensiondev/perps-react', () => ({ usePerpsComputedAccountValue: () => state.perps }));
vi.mock('@tanstack/react-query', () => ({ useQuery: () => state.account }));
vi.mock('#/helpers/cards/isCardsEnabled.js', () => ({ isCardsEnabled: () => false }));
vi.mock('#/hooks/cards/useCardsPortfolioValue.js', () => ({
    useCardsPortfolioValue: () => ({ portfolio: null, isLoading: false, hasAccount: false }),
}));
vi.mock('#/hooks/useCachedWalletAddresses.js', () => ({ useCachedWalletAddresses: () => state.addresses }));
vi.mock('#/hooks/usePolymarketBalance.js', () => ({ usePolymarketBalance: () => state.predictions }));
vi.mock('#/hooks/useTotalBalance.js', () => ({ useTotalBalance: () => state.tokens }));
vi.mock('#/queries/firefly/getPolymarketAccountQueryOptions.js', () => ({
    getPolymarketAccountQueryOptions: () => ({}),
}));

const { useTotalPortfolioValue } = await import('#/hooks/useTotalPortfolioValue.js');

function read() {
    let result: ReturnType<typeof useTotalPortfolioValue> | undefined;
    function Probe() {
        result = useTotalPortfolioValue();
        return null;
    }
    renderToStaticMarkup(<Probe />);
    return result!;
}

describe('useTotalPortfolioValue', () => {
    beforeEach(() => {
        state.addresses = { evmAddress: '0xowner', solanaAddress: 'sol', isPrivyReady: true, isLoading: false };
        state.tokens = { data: '10', isLoading: false, isError: false };
        state.account = { data: { proxyAddress: '0xproxy' }, isLoading: false, isError: false, error: null };
        state.predictions = { totalBalance: '5', availableBalance: '5', isLoading: false, isError: false };
        state.perps = { accountValue: '3', withdrawable: '3', isQueryPending: false, error: null };
    });

    it('sums the accounts once all of them are loaded', () => {
        const { total, isLoading, loading } = read();
        expect(total).toBe('18');
        expect(isLoading).toBe(false);
        expect(loading).toEqual({ tokens: false, predictions: false, perps: false, cards: false });
    });

    it('keeps a slow predictions account from holding back the others', () => {
        state.account = { data: undefined, isLoading: true };
        const { isLoading, loading, perAccount } = read();
        expect(loading).toEqual({ tokens: false, predictions: true, perps: false, cards: false });
        expect(perAccount).toMatchObject({ tokens: '10', perps: '3' });
        expect(isLoading).toBe(true);
    });

    it('reports tokens as loading while cached addresses wait for Privy', () => {
        state.addresses = { ...state.addresses, isPrivyReady: false };
        state.tokens = { data: undefined, isLoading: false };
        expect(read().loading).toEqual({ tokens: true, predictions: false, perps: false, cards: false });
    });

    it('reports withdrawable balances apart from the account values', () => {
        state.predictions = { totalBalance: '50', availableBalance: '2', isLoading: false };
        state.perps = { accountValue: '30', withdrawable: '4', isQueryPending: false, error: null };
        const { perAccount, withdrawable } = read();
        expect(perAccount).toEqual({ tokens: '10', predictions: '50', perps: '30', cards: '0' });
        expect(withdrawable).toEqual({ tokens: '10', predictions: '2', perps: '4' });
    });

    it('reports no error once every account is loaded', () => {
        expect(read().hasError).toEqual({ tokens: false, predictions: false, perps: false, cards: false });
    });

    it('reports a Perps error even when a partial failure leaves a $0 value', () => {
        state.perps = { accountValue: '0.0', withdrawable: '0.0', isQueryPending: false, error: new Error('down') };
        expect(read().hasError).toEqual({ tokens: false, predictions: false, perps: true, cards: false });
    });

    it('waits for the pending Perps requests before reporting an error', () => {
        state.perps = { accountValue: undefined, isQueryPending: true, error: new Error('down') };
        const { hasError, loading } = read();
        expect(hasError.perps).toBe(false);
        expect(loading.perps).toBe(true);
    });

    it('reports a failed Tokens request', () => {
        state.tokens = { data: undefined, isLoading: false, isError: true };
        expect(read().hasError.tokens).toBe(true);
    });

    it('tells a failed Predictions account request from an account not opened yet', () => {
        state.account = { data: undefined, isLoading: false, isError: true, error: new Error('down') };
        expect(read().hasError.predictions).toBe(true);

        state.account = { ...state.account, error: new InvalidPolymarketAccountError() };
        expect(read().hasError.predictions).toBe(false);
    });
});

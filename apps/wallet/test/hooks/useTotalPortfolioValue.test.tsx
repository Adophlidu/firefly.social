import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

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
        state.tokens = { data: '10', isLoading: false };
        state.account = { data: { proxyAddress: '0xproxy' }, isLoading: false };
        state.predictions = { totalBalance: '5', isLoading: false };
        state.perps = { accountValue: 3, isQueryPending: false };
    });

    it('sums the accounts once all of them are loaded', () => {
        const { total, isLoading, loading } = read();
        expect(total).toBe('18');
        expect(isLoading).toBe(false);
        expect(loading).toEqual({ tokens: false, predictions: false, perps: false });
    });

    it('keeps a slow predictions account from holding back the others', () => {
        state.account = { data: undefined, isLoading: true };
        const { isLoading, loading, perAccount } = read();
        expect(loading).toEqual({ tokens: false, predictions: true, perps: false });
        expect(perAccount).toMatchObject({ tokens: '10', perps: '3' });
        expect(isLoading).toBe(true);
    });

    it('reports tokens as loading while cached addresses wait for Privy', () => {
        state.addresses = { ...state.addresses, isPrivyReady: false };
        state.tokens = { data: undefined, isLoading: false };
        expect(read().loading).toEqual({ tokens: true, predictions: false, perps: false });
    });
});

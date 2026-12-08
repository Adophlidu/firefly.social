import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ModalType } from '#/configs/modalRoutes.js';
import { clearBetDepositReturn, getBetDepositReturnPath } from '#/helpers/betDepositReturn.js';
import { useOpenBetDeposit } from '#/hooks/bet/useOpenBetDeposit.js';

const mocks = vi.hoisted(() => ({
    navigate: vi.fn(async () => {}),
    totalBalance: '0' as string | undefined,
}));

vi.mock('@tanstack/react-router', () => ({ useNavigate: () => mocks.navigate }));
vi.mock('#/hooks/useTotalBalance.js', () => ({ useTotalBalance: () => ({ data: mocks.totalBalance }) }));
vi.mock('#/hooks/useTotalPortfolioValue.js', () => ({
    useTotalPortfolioValue: () => ({
        total: '0',
        perAccount: { tokens: '0', predictions: '0', perps: '0' },
        withdrawable: { tokens: '0', predictions: '0', perps: '0' },
        isLoading: false,
        loading: { tokens: false, predictions: false, perps: false },
        hasError: { tokens: false, predictions: false, perps: false },
        activated: { tokens: true, predictions: false, perps: false },
    }),
}));

const origin = { pathname: '/bet/event/market', search: { outcome: '1', amount: '10', funding: '1' } };

describe('useOpenBetDeposit', () => {
    beforeEach(() => mocks.navigate.mockClear());
    afterEach(() => clearBetDepositReturn());

    it('keeps the existing routes without an origin', async () => {
        mocks.totalBalance = '0';
        await useOpenBetDeposit()();
        expect(mocks.navigate).toHaveBeenCalledExactlyOnceWith({
            to: '/bet',
            search: { modal: ModalType.DepositViaCrypto },
        });

        mocks.navigate.mockClear();
        mocks.totalBalance = '100';
        await useOpenBetDeposit()();
        expect(mocks.navigate).toHaveBeenCalledExactlyOnceWith({ to: '/bet/deposit' });
        expect(getBetDepositReturnPath()).toBeUndefined();
    });

    it('forgets an order form the user left when a deposit starts from elsewhere', async () => {
        mocks.totalBalance = '100';
        await useOpenBetDeposit()(origin);
        expect(getBetDepositReturnPath()).toBeDefined();

        await useOpenBetDeposit()();
        expect(getBetDepositReturnPath()).toBeUndefined();
    });

    it('opens the QR deposit over the order form, with the form in the URL', async () => {
        mocks.totalBalance = '0';
        await useOpenBetDeposit()(origin);

        expect(mocks.navigate).toHaveBeenCalledExactlyOnceWith({
            to: origin.pathname,
            search: { ...origin.search, modal: ModalType.DepositViaCrypto },
            replace: true,
        });
        expect(getBetDepositReturnPath()).toBeUndefined();
    });

    it('writes the form into the URL before leaving for the deposit page, and returns there', async () => {
        mocks.totalBalance = '100';
        await useOpenBetDeposit()(origin);

        expect(mocks.navigate.mock.calls).toEqual([
            [{ to: origin.pathname, search: origin.search, replace: true }],
            [{ to: '/bet/deposit' }],
        ]);
        expect(getBetDepositReturnPath()).toBe('/bet/event/market?outcome=1&amount=10&funding=1');
    });
});

/// @vitest-environment jsdom

import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { WalletTelemetryEventId } from '#/helpers/swap/swapAnalytics.js';
import { useOpenPerpsDeposit } from '#/hooks/perps/useOpenPerpsDeposit.js';

const mocks = vi.hoisted(() => ({
    navigate: vi.fn(async () => {}),
    totalBalance: '0' as string | undefined,
    perAccount: { tokens: '0', predictions: '0', perps: '0' },
    withdrawable: { tokens: '0', predictions: '0', perps: '0' },
    capturePerpsWalletEvent: vi.fn(),
    capturePerpsWalletEventAndWait: vi.fn(async () => {}),
}));

vi.mock('@tanstack/react-router', () => ({ useNavigate: () => mocks.navigate }));
vi.mock('#/hooks/useTotalBalance.js', () => ({ useTotalBalance: () => ({ data: mocks.totalBalance }) }));
vi.mock('#/hooks/useTotalPortfolioValue.js', () => ({
    useTotalPortfolioValue: () => ({
        total: '0',
        perAccount: mocks.perAccount,
        withdrawable: mocks.withdrawable,
        isLoading: false,
        loading: { tokens: false, predictions: false, perps: false },
        hasError: { tokens: false, predictions: false, perps: false },
        activated: { tokens: true, predictions: false, perps: false },
    }),
}));
vi.mock('#/helpers/perpsTelemetry.js', () => ({
    capturePerpsWalletEvent: mocks.capturePerpsWalletEvent,
    capturePerpsWalletEventAndWait: mocks.capturePerpsWalletEventAndWait,
}));

const ADDRESS = '0x0000000000000000000000000000000000000001';
const reactTestEnvironment = globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean };

let container: HTMLDivElement;
let root: Root;
let triggerDeposit: ((address?: string | null) => Promise<void>) | undefined;

function Harness() {
    triggerDeposit = useOpenPerpsDeposit();
    return null;
}

async function mountHarness() {
    await act(async () => {
        root.render(<Harness />);
    });
}

beforeAll(() => {
    reactTestEnvironment.IS_REACT_ACT_ENVIRONMENT = true;
});

afterAll(() => {
    reactTestEnvironment.IS_REACT_ACT_ENVIRONMENT = false;
});

beforeEach(() => {
    vi.clearAllMocks();
    mocks.totalBalance = '0';
    mocks.perAccount = { tokens: '0', predictions: '0', perps: '0' };
    mocks.withdrawable = { tokens: '0', predictions: '0', perps: '0' };
    triggerDeposit = undefined;
    container = document.createElement('div');
    document.body.append(container);
    root = createRoot(container);
});

afterEach(() => {
    act(() => root.unmount());
    container.remove();
});

describe('useOpenPerpsDeposit', () => {
    it.each(['0', '0.05', undefined])(
        'routes silently to crypto QR deposit when Firefly wallet balance is %s',
        async (balance) => {
            mocks.totalBalance = balance;
            await mountHarness();

            await triggerDeposit?.(ADDRESS);

            expect(mocks.navigate).toHaveBeenCalledExactlyOnceWith({
                to: '/deposit',
                search: { account: 'perps' },
            });
            expect(mocks.capturePerpsWalletEventAndWait).not.toHaveBeenCalled();
            expect(mocks.capturePerpsWalletEvent).not.toHaveBeenCalled();
        },
    );

    it('opens the swap-based perps deposit page when Firefly wallet holds at least $0.1', async () => {
        mocks.totalBalance = '0.1';
        await mountHarness();

        await triggerDeposit?.(ADDRESS);

        expect(mocks.capturePerpsWalletEventAndWait).toHaveBeenCalledExactlyOnceWith(
            WalletTelemetryEventId.PERPS_ADD_FUNDS_OPEN_SUCCESS,
            { firefly_wallet_address: ADDRESS },
        );
        expect(mocks.navigate).toHaveBeenCalledExactlyOnceWith({ to: '/perps/deposit' });
    });

    it('routes to Transfer with explicit richest non-target from when other accounts hold ≥ $10 transferable', async () => {
        mocks.totalBalance = '15';
        mocks.withdrawable = { tokens: '15', predictions: '4', perps: '500' };
        await mountHarness();

        await triggerDeposit?.(ADDRESS);

        expect(mocks.navigate).toHaveBeenCalledExactlyOnceWith({
            to: '/transfer',
            search: { from: 'tokens', to: 'perps' },
        });
        expect(mocks.capturePerpsWalletEventAndWait).not.toHaveBeenCalled();
    });

    it('stays on swap-based deposit when other accounts have $50 locked positions but only $9.99 transferable', async () => {
        mocks.totalBalance = '5';
        mocks.perAccount = { tokens: '5', predictions: '54.99', perps: '100' };
        mocks.withdrawable = { tokens: '5', predictions: '4.99', perps: '100' };
        await mountHarness();

        await triggerDeposit?.(ADDRESS);

        expect(mocks.navigate).toHaveBeenCalledExactlyOnceWith({ to: '/perps/deposit' });
    });
});

/// @vitest-environment jsdom

import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { WalletTelemetryEventId } from '#/helpers/swap/swapAnalytics.js';
import { useOpenPerpsDeposit } from '#/hooks/perps/useOpenPerpsDeposit.js';

const mocks = vi.hoisted(() => ({
    navigate: vi.fn(async () => {}),
    totalBalance: '0' as string | undefined,
    capturePerpsWalletEvent: vi.fn(),
    capturePerpsWalletEventAndWait: vi.fn(async () => {}),
}));

vi.mock('@tanstack/react-router', () => ({ useNavigate: () => mocks.navigate }));
vi.mock('#/hooks/useTotalBalance.js', () => ({ useTotalBalance: () => ({ data: mocks.totalBalance }) }));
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
});

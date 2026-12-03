/// @vitest-environment jsdom

import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { act, type ComponentType, type PropsWithChildren } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { WalletTelemetryEventId } from '#/helpers/swap/swapAnalytics.js';
import { Route } from '#/routes/perps.deposit.js';

const mocks = vi.hoisted(() => ({
    navigate: vi.fn(),
    capturePerpsWalletEvent: vi.fn(),
}));

vi.mock('@tanstack/react-router', () => ({
    createFileRoute: () => (options: unknown) => options,
    useNavigate: () => mocks.navigate,
    useRouter: () => ({ history: { back: vi.fn(), length: 1 } }),
    useCanGoBack: () => true,
}));
vi.mock('#/components/Perps/PerpsAccountModeGuard.js', () => ({
    PerpsAccountModeGuard: ({ children }: PropsWithChildren) => <>{children}</>,
}));
vi.mock('#/helpers/perpsTelemetry.js', () => ({
    capturePerpsWalletEvent: mocks.capturePerpsWalletEvent,
    capturePerpsWalletEventAndWait: vi.fn(),
    createPerpsDepositTelemetryParameters: vi.fn(),
}));
vi.mock('#/hooks/perps/usePerpsDepositToken.js', () => ({
    resolvePerpsDepositReceivedUsdc: () => '0',
    usePerpsDepositToken: () => ({
        token: null,
        isLoading: false,
        isBalanceLoading: false,
        isDefaultTokenLoading: true,
        receiveToken: null,
    }),
}));
vi.mock('#/hooks/useCachedWalletAddresses.js', () => ({
    useEmbeddedWalletAddresses: () => ({
        evmAddress: null,
        solanaAddress: null,
        isLoading: true,
        isPrivyReady: false,
    }),
}));
vi.mock('#/hooks/bet/useCheckGasForDeposit.js', () => ({
    useCheckGasForDeposit: () => ({ isInsufficientGas: false, isLoading: false }),
}));
vi.mock('#/hooks/perps/useCheckGasForPerpsArbUsdcDeposit.js', () => ({
    useCheckGasForPerpsArbUsdcDeposit: () => ({ isInsufficientGas: false, isLoading: false }),
}));
vi.mock('#/hooks/perps/useDepositToHyperliquid.js', () => ({
    useDepositToHyperliquid: () => ({ mutateAsync: vi.fn(), isPending: false }),
}));
vi.mock('#/hooks/swap/useGoToSelectToken.js', () => ({ useGoToSelectToken: () => vi.fn() }));
vi.mock('#/hooks/swap/useNativeTokenGasReserve.js', () => ({
    useNativeTokenGasReserve: () => ({ gasReserve: '0', isLoading: false }),
}));
vi.mock('#/hooks/swap/useSwapQuoteCore.js', () => ({
    useSwapQuoteCore: () => ({ quote: null, isLoading: false }),
}));

const reactTestEnvironment = globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean };

let container: HTMLDivElement;
let root: Root;

beforeAll(() => {
    reactTestEnvironment.IS_REACT_ACT_ENVIRONMENT = true;
    i18n.load('en', {});
    i18n.activate('en');
});

afterAll(() => {
    reactTestEnvironment.IS_REACT_ACT_ENVIRONMENT = false;
});

beforeEach(() => {
    vi.clearAllMocks();
    container = document.createElement('div');
    document.body.append(container);
    root = createRoot(container);
});

afterEach(() => {
    act(() => root.unmount());
    container.remove();
});

describe('PerpsDepositPage header QR shortcut', () => {
    it('renders the QR button and opens the perps crypto deposit flow with click telemetry', async () => {
        const Page = (Route as unknown as { component: ComponentType }).component;

        await act(async () => {
            root.render(
                <I18nProvider i18n={i18n}>
                    <Page />
                </I18nProvider>,
            );
        });

        const qrButton = container.querySelector<HTMLButtonElement>('button[aria-label="Deposit via QR code"]');
        expect(qrButton).not.toBeNull();

        await act(async () => {
            qrButton?.click();
        });

        expect(mocks.capturePerpsWalletEvent).toHaveBeenCalledExactlyOnceWith(
            WalletTelemetryEventId.PERPS_DEPOSIT_VIA_CRYPTO_CLICK,
            {},
        );
        expect(mocks.navigate).toHaveBeenCalledExactlyOnceWith({
            to: '/deposit',
            search: { account: 'perps' },
        });
    });
});

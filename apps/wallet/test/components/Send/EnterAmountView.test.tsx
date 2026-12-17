// @vitest-environment jsdom

import { NetworkType } from '@dimensiondev/enums';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, createElement, type ReactNode } from 'react';
import { FormProvider, useForm } from 'react-hook-form';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { EnterAmountView } from '#/components/SendTransactionModal/EnterAmountView.js';
import type { FormValues } from '#/components/SendTransactionModal/types.js';
import { TransactionStatusUncertainError } from '#/constants/error.js';
import type { Token } from '#/providers/types/Transfer.js';

import { mount } from '../Cards/render.js';

const SENDER = '0x595fa5a05f18f51a9d068a6f65f9ab49d1d82ad8';
const RECIPIENT = '0x5700560633f9d27fb7c657950d5a1e17955c0fa2';
const USDC: Token = {
    id: '0x3c499c542cef5e3811e1192ce70d8cc03d5c3359',
    chainId: 137,
    decimals: 6,
    symbol: 'USDC',
    name: 'USDC',
    balance: '100',
    price: 1,
    networkType: NetworkType.Ethereum,
} as Token;

const mocks = vi.hoisted(() => ({
    navigate: vi.fn(),
    routerNavigate: vi.fn(),
    transferOnChain: vi.fn(),
}));

vi.mock('@tanstack/react-router', () => ({
    Navigate: () => null,
    useNavigate: () => mocks.navigate,
    useRouter: () => ({ navigate: mocks.routerNavigate }),
}));
vi.mock('@dimensiondev/ui/LoadingIcon', () => ({ LoadingIcon: () => null }));
vi.mock('#/components/NavigationBar.js', () => ({ NavigationBar: () => null }));
vi.mock('#/components/FlowStepper.js', () => ({ FlowStepper: () => null }));
vi.mock('#/components/Send/CardsSendAmountForm.js', () => ({ CardsSendAmountForm: () => null }));
vi.mock('#/components/Send/CompositeAmountForm.js', () => ({ CompositeAmountForm: () => null }));
vi.mock('#/components/Send/SendFeeLine.js', () => ({
    SendFeeLine: () => null,
    SendNetworkFeeLine: () => null,
}));
vi.mock('#/components/Send/SendQuickAmounts.js', () => ({ SendQuickAmounts: () => null }));
vi.mock('#/components/SendTransactionModal/types.js', async (importOriginal) => ({
    ...(await importOriginal<typeof import('#/components/SendTransactionModal/types.js')>()),
    useSendStepSearch: () => ({ account: 'tokens' }),
    useSendToken: () => ({ token: USDC, account: 'tokens' }),
}));
vi.mock('#/hooks/send/useSendAmountSteps.js', () => ({
    useSendFormSteps: () => [],
    useSendAmountStepClick: () => () => {},
}));
vi.mock('#/hooks/send/useSendNetworkFeeQuery.js', () => ({
    useSendNetworkFeeQuery: () => ({ data: null }),
}));
vi.mock('#/hooks/send/useSendOnChainTransfer.js', () => ({
    useSendOnChainTransfer: () => mocks.transferOnChain,
}));
vi.mock('#/hooks/useCachedWalletAddresses.js', () => ({
    useEmbeddedWalletAddresses: () => ({ evmAddress: SENDER, solanaAddress: 'sol' }),
}));
vi.mock('#/hooks/useRecentRecipients.js', () => ({ recordRecentRecipient: vi.fn() }));
vi.mock('#/helpers/send/sendTelemetry.js', () => ({ captureSendCall: vi.fn(), captureSendSuccess: vi.fn() }));
vi.mock('#/helpers/enqueueMessage.js', () => ({ enqueueErrorMessage: vi.fn() }));
vi.mock('#/connectors/PrivySolanaWalletAdapter.js', () => ({ privySolanaProvider: {} }));
vi.mock('#/providers/solana/Transfer.js', () => ({ SolanaTransfer: class {} }));
vi.mock('#/providers/ethereum/Transfer.js', () => ({
    EthereumTransfer: {
        getAvailableBalance: async () => '100',
    },
}));

let view: ReturnType<typeof mount> | undefined;

function Form({ children }: { children: ReactNode }) {
    const methods = useForm<FormValues>({ defaultValues: { token: USDC, to: RECIPIENT, amount: '10' } });
    return createElement(FormProvider, methods, children);
}

beforeEach(() => {
    vi.clearAllMocks();
});

afterEach(() => {
    view?.unmount();
    view = undefined;
});

describe('EnterAmountView', () => {
    it('ignores a second submit dispatched before the loading state commits', async () => {
        let resolveTransfer!: (hash: string) => void;
        mocks.transferOnChain.mockImplementation(
            () =>
                new Promise<string>((resolve) => {
                    resolveTransfer = resolve;
                }),
        );

        const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
        view = mount(
            createElement(QueryClientProvider, { client }, createElement(Form, null, createElement(EnterAmountView))),
        );
        for (let tick = 0; tick < 3; tick += 1) {
            await act(async () => {
                await new Promise((resolve) => setTimeout(resolve, 0));
            });
        }

        const form = view.container.querySelector('form')!;
        await act(async () => {
            form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
            form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
            await new Promise((resolve) => setTimeout(resolve, 0));
        });

        expect(mocks.transferOnChain).toHaveBeenCalledTimes(1);

        await act(async () => {
            resolveTransfer('0xok');
            await new Promise((resolve) => setTimeout(resolve, 0));
        });
    });

    it('keeps the form locked while navigation to FailedView is pending after an uncertain error', async () => {
        const uncertain = new TransactionStatusUncertainError('operation was aborted due to timeout');
        mocks.transferOnChain.mockRejectedValueOnce(uncertain);
        let resolveNavigate!: () => void;
        mocks.routerNavigate.mockImplementationOnce(
            () =>
                new Promise<void>((resolve) => {
                    resolveNavigate = resolve;
                }),
        );

        const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
        view = mount(
            createElement(QueryClientProvider, { client }, createElement(Form, null, createElement(EnterAmountView))),
        );
        for (let tick = 0; tick < 3; tick += 1) {
            await act(async () => {
                await new Promise((resolve) => setTimeout(resolve, 0));
            });
        }

        const form = view.container.querySelector('form')!;
        const confirm = view.container.querySelector<HTMLButtonElement>('button[type="submit"]')!;
        await act(async () => {
            form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
            await new Promise((resolve) => setTimeout(resolve, 0));
        });

        expect(mocks.routerNavigate).toHaveBeenCalledWith(
            expect.objectContaining({ to: '/send/failed', state: { error: uncertain } }),
        );
        expect(confirm.disabled).toBe(true);

        // Second click and Enter/submit while the route transition is still pending must be ignored.
        await act(async () => {
            confirm.click();
            form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
            await new Promise((resolve) => setTimeout(resolve, 0));
        });

        expect(mocks.transferOnChain).toHaveBeenCalledTimes(1);

        // Even once navigation resolves on a still-mounted view, the uncertain lock remains until unmount.
        await act(async () => {
            resolveNavigate();
            await new Promise((resolve) => setTimeout(resolve, 0));
            form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
            await new Promise((resolve) => setTimeout(resolve, 0));
        });

        expect(mocks.transferOnChain).toHaveBeenCalledTimes(1);
    });

    it('releases the submit lock after a confirmed failure', async () => {
        const confirmed = new Error('1 Failed PIN code attempt.');
        mocks.transferOnChain.mockRejectedValueOnce(confirmed).mockResolvedValueOnce('0xretry');

        const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
        view = mount(
            createElement(QueryClientProvider, { client }, createElement(Form, null, createElement(EnterAmountView))),
        );
        for (let tick = 0; tick < 3; tick += 1) {
            await act(async () => {
                await new Promise((resolve) => setTimeout(resolve, 0));
            });
        }

        const form = view.container.querySelector('form')!;
        await act(async () => {
            form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
            await new Promise((resolve) => setTimeout(resolve, 0));
        });

        expect(mocks.routerNavigate).toHaveBeenCalledWith(
            expect.objectContaining({ to: '/send/failed', state: { error: confirmed } }),
        );

        await act(async () => {
            form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
            await new Promise((resolve) => setTimeout(resolve, 0));
        });

        expect(mocks.transferOnChain).toHaveBeenCalledTimes(2);
    });
});

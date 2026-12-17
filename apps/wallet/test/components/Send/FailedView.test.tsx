// @vitest-environment jsdom

import { NetworkType } from '@dimensiondev/enums';
import { act, createElement, type ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { FailedView } from '#/components/SendTransactionModal/FailedView.js';
import { TransactionStatusUncertainError } from '#/constants/error.js';
import { tryFreeGasTransaction } from '#/helpers/freeGas/tryFreeGasTransaction.js';
import { FireflyEndpoint } from '#/providers/firefly/endpoint.js';
import { FreeGasTxType } from '#/providers/types/FreeGas.js';
import type { Token } from '#/providers/types/Transfer.js';

import { mount } from '../Cards/render.js';

const mocks = vi.hoisted(() => ({
    navigate: vi.fn(),
    locationState: {} as { error?: Error },
    token: undefined as Token | undefined,
    captureException: vi.fn(),
}));

vi.mock('@tanstack/react-router', () => ({
    Navigate: () => null,
    useLocation: () => ({ state: mocks.locationState }),
    useNavigate: () => mocks.navigate,
}));
vi.mock('@dimensiondev/exception-tracker', () => ({
    ExceptionId: { CUSTOM_ERROR: 'custom_error' },
    captureException: mocks.captureException,
}));
vi.mock('@dimensiondev/ui/LoadingIcon', () => ({ LoadingIcon: () => null }));
vi.mock('#/components/NavigationBar.js', () => ({
    NavigationBar: ({ children, onBack }: { children: ReactNode; onBack?: () => void }) =>
        createElement(
            'div',
            null,
            createElement('button', { type: 'button', 'data-testid': 'back', onClick: onBack }, 'Back'),
            createElement('span', null, children),
        ),
}));
vi.mock('#/components/SendTransactionModal/types.js', async (importOriginal) => ({
    ...(await importOriginal<typeof import('#/components/SendTransactionModal/types.js')>()),
    useSendStepSearch: () => ({ account: 'tokens' }),
    useSendToken: () => ({ token: mocks.token, account: 'tokens' }),
}));
vi.mock('#/helpers/enqueueMessage.js', () => ({
    enqueueSuccessMessage: vi.fn(),
}));
vi.mock('#/configs/queryClient.js', () => ({ queryClient: { invalidateQueries: vi.fn() } }));
vi.mock('#/store/fireflyEndpoint.js', () => ({
    getFireflyEndpoint: () => new FireflyEndpoint({ baseURL: 'https://api.example.com' }),
}));
vi.mock('#/helpers/freeGas/checkFreeGasEligibility.js', () => ({
    checkFreeGasEligibility: vi.fn().mockResolvedValue(true),
}));
vi.mock('#/helpers/withPinCodeCheck.js', () => ({
    withPinCodeCheck: <T,>(callback: (pinCodeHash?: string) => Promise<T>) => callback('mock-pin'),
}));
vi.mock('@dimensiondev/web3/chains/isFreeGasSupportedChain', () => ({ isFreeGasSupportedChain: () => true }));
vi.mock('@dimensiondev/web3/utils/resolvePublicRpcUrl', () => ({
    resolvePublicRpcUrl: () => 'http://localhost:8545',
}));
vi.mock('@dimensiondev/web3/actions/createWagmiPublicClient', () => ({
    createWagmiPublicClient: () => ({
        getTransactionCount: vi.fn().mockResolvedValue(6),
        estimateGas: vi.fn().mockResolvedValue(50_000n),
        estimateFeesPerGas: vi.fn().mockResolvedValue({
            maxFeePerGas: 300_000_000_000n,
            maxPriorityFeePerGas: 30_000_000_000n,
        }),
        getGasPrice: vi.fn().mockResolvedValue(280_000_000_000n),
    }),
}));

let view: ReturnType<typeof mount> | undefined;

beforeEach(() => {
    vi.clearAllMocks();
    mocks.token = {
        id: '0x3c499c542cef5e3811e1192ce70d8cc03d5c3359',
        chainId: 137,
        decimals: 6,
        symbol: 'USDC',
        networkType: NetworkType.Ethereum,
    } as Token;
});

afterEach(() => {
    view?.unmount();
    view = undefined;
});

function clickButton(container: HTMLElement, label: string) {
    const button = Array.from(container.querySelectorAll('button')).find((el) => el.textContent?.includes(label));
    if (!button) throw new Error(`Button "${label}" not found`);
    act(() => {
        button.click();
    });
}

describe('FailedView', () => {
    it('warns instead of offering Try again when the submission status is uncertain', () => {
        mocks.locationState = { error: new TransactionStatusUncertainError('operation was aborted due to timeout') };
        view = mount(createElement(FailedView));

        expect(view.container.textContent).toContain('Transaction unconfirmed');
        expect(view.container.textContent).toContain(
            'Your transfer may have already been sent. Check your activities before trying again.',
        );
        expect(view.container.textContent).toContain('operation was aborted due to timeout');
        expect(view.container.textContent).not.toContain('Try again');
        expect(view.container.textContent).not.toContain('Transaction failed');

        clickButton(view.container, 'View activities');
        expect(mocks.navigate).toHaveBeenCalledWith({
            to: '/tokens/activities',
            search: { network: NetworkType.Ethereum },
            replace: true,
        });

        act(() => {
            view?.container.querySelector<HTMLButtonElement>('[data-testid="back"]')?.click();
        });
        expect(mocks.navigate).toHaveBeenLastCalledWith({ to: '/' });
    });

    it('keeps Transaction failed and Try again for confirmed failures', () => {
        mocks.locationState = { error: new Error('Invalid PIN code') };
        view = mount(createElement(FailedView));

        expect(view.container.textContent).toContain('Transaction failed');
        expect(view.container.textContent).toContain('Invalid PIN code');

        clickButton(view.container, 'Try again');
        expect(mocks.navigate).toHaveBeenCalledWith({
            to: '/send/amount',
            search: { account: 'tokens' },
            replace: true,
        });
    });

    it.each([
        [408, { code: 408, error: ['Request Timeout'] }, 'Request Timeout'],
        [500, { code: 1000, error: ['Unknown exception'] }, 'Unknown exception'],
        [503, { code: 503, error: ['Service Unavailable'] }, 'Service Unavailable'],
    ])('hides Try again for JSON HTTP %i free-gas errors', async (status, payload, expectedMessage) => {
        const fetchMock = vi.fn<typeof fetch>().mockResolvedValueOnce(Response.json(payload, { status }));
        vi.stubGlobal('fetch', fetchMock);
        try {
            const error = await tryFreeGasTransaction({
                chainId: 137,
                txType: FreeGasTxType.TokenTransfer,
                from: '0x0000000000000000000000000000000000000001',
                to: '0x3c499c542cef5e3811e1192ce70d8cc03d5c3359',
                data: '0x',
            }).catch((caught: unknown) => caught);

            expect(error).toBeInstanceOf(TransactionStatusUncertainError);
            mocks.locationState = { error: error as Error };
            view = mount(createElement(FailedView));

            expect(view.container.textContent).toContain('Transaction unconfirmed');
            expect(view.container.textContent).toContain(expectedMessage);
            expect(view.container.textContent).toContain('View activities');
            expect(view.container.textContent).not.toContain('Try again');
        } finally {
            vi.unstubAllGlobals();
        }
    });
});

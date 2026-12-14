// @vitest-environment jsdom

import { UserRejectionError } from '@dimensiondev/utils/error';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BigNumber } from 'bignumber.js';
import { act, createElement, type ReactNode } from 'react';
import { FormProvider, useForm } from 'react-hook-form';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { CardsSendAmountForm } from '#/components/Send/CardsSendAmountForm.js';
import type { FormValues } from '#/components/SendTransactionModal/types.js';
import { RenaissApiError } from '#/providers/renaiss/renaissEndpoint.js';
import type { Token } from '#/providers/types/Transfer.js';

import { mount } from '../Cards/render.js';

const USDT = '0x55d398326f99059fF775485246999027B3197955';
const HOSTED = '0x00000000000000000000000000000000000000c1';
const PRIVY = '0x00000000000000000000000000000000000000aa';
const RECIPIENT = '0x00000000000000000000000000000000000000bb';

const mocks = vi.hoisted(() => ({
    navigate: vi.fn(),
    mutateAsync: vi.fn(),
    prepare: vi.fn(),
    enqueueError: vi.fn(),
    enqueueSuccess: vi.fn(),
    limitToast: vi.fn(),
    cash: '50' as string | null,
}));

vi.mock('@tanstack/react-router', () => ({ useNavigate: () => mocks.navigate, useRouter: () => ({}) }));
vi.mock('@dimensiondev/hooks/useDebouncedValue', () => ({ useDebouncedValue: (value: unknown) => value }));
vi.mock('@dimensiondev/ui/LoadingIcon', () => ({ LoadingIcon: () => null }));
vi.mock('#/components/FlowStepper.js', () => ({ FlowStepper: () => null }));
vi.mock('#/components/Send/SendQuickAmounts.js', () => ({ SendQuickAmounts: () => null }));
vi.mock('#/hooks/send/useSendAmountSteps.js', () => ({
    useSendFormSteps: () => [],
    useSendAmountStepClick: () => () => {},
}));
vi.mock('#/components/SendTransactionModal/types.js', async (importOriginal) => ({
    ...(await importOriginal<typeof import('#/components/SendTransactionModal/types.js')>()),
    useSendStepSearch: () => ({ account: 'cards' }),
}));
vi.mock('#/hooks/useCachedWalletAddresses.js', () => ({
    useEmbeddedWalletAddresses: () => ({ evmAddress: PRIVY, solanaAddress: null }),
}));
vi.mock('#/hooks/cards/useRenaissAccount.js', () => ({ useRenaissAccount: () => ({ accountAddress: HOSTED }) }));
vi.mock('#/hooks/cards/useCardsPortfolioValue.js', () => ({
    useCardsPortfolioValue: () => ({ cash: mocks.cash === null ? null : new BigNumber(mocks.cash) }),
}));
vi.mock('#/hooks/cards/useCardsWithdraw.js', () => ({
    useCardsWithdraw: () => ({ mutateAsync: mocks.mutateAsync, isPending: false }),
}));
vi.mock('#/providers/renaiss/renaissApi.js', () => ({
    getRenaissFunding: vi.fn(async () => ({
        chainId: 56,
        chainName: 'BNB Chain',
        token: { address: USDT, symbol: 'USDT', decimals: 18 },
    })),
    prepareRenaissWithdraw: mocks.prepare,
}));
vi.mock('#/helpers/withSkipPinCodeCheck.js', () => ({ withSkipPinCodeCheck: (run: () => unknown) => run() }));
vi.mock('#/helpers/enqueueMessage.js', () => ({
    enqueueErrorMessage: mocks.enqueueError,
    enqueueSuccessMessage: mocks.enqueueSuccess,
    enqueueLoadingMessage: vi.fn(),
    closeSnackbar: vi.fn(),
}));
vi.mock('#/helpers/cards/cardsWithdrawLimit.js', async (importOriginal) => ({
    ...(await importOriginal<typeof import('#/helpers/cards/cardsWithdrawLimit.js')>()),
    enqueueCardsWithdrawLimitMessage: mocks.limitToast,
}));
vi.mock('#/helpers/swap/swapAnalytics.js', async (importOriginal) => ({
    ...(await importOriginal<typeof import('#/helpers/swap/swapAnalytics.js')>()),
    captureWalletTelemetryEvent: vi.fn(),
}));
vi.mock('#/helpers/send/sendTelemetry.js', () => ({ captureSendCall: vi.fn(), captureSendSuccess: vi.fn() }));
vi.mock('#/hooks/useRecentRecipients.js', () => ({ recordRecentRecipient: vi.fn() }));

function token(overrides: Partial<Token> = {}): Token {
    return {
        chainId: 56,
        id: USDT,
        symbol: 'USDT',
        decimals: 18,
        networkType: 'ethereum',
        ...overrides,
    } as Token;
}

let view: ReturnType<typeof mount> | undefined;

function Form({ values, children }: { values: Partial<FormValues>; children: ReactNode }) {
    const methods = useForm<FormValues>({ defaultValues: { to: '', amount: '', ...values } });
    return createElement(FormProvider, methods, children);
}

async function render(values: Partial<FormValues>) {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    view = mount(
        createElement(
            QueryClientProvider,
            { client },
            createElement(Form, { values }, createElement(CardsSendAmountForm)),
        ),
    );
    // Let the funding and allowance queries settle (each answers on a later tick).
    for (let tick = 0; tick < 5; tick += 1) {
        await act(async () => {
            await new Promise((resolve) => setTimeout(resolve, 0));
        });
    }
    return view.container;
}

function submit(container: HTMLElement) {
    return act(async () => {
        container.querySelector('form')?.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
        await new Promise((resolve) => setTimeout(resolve, 0));
    });
}

beforeEach(() => {
    vi.clearAllMocks();
    mocks.cash = '50';
    mocks.prepare.mockResolvedValue({ gasSponsorship: { remaining: 3, limit: 5 } });
    mocks.mutateAsync.mockResolvedValue({ status: 'success', hash: '0xhash' });
});

afterEach(() => {
    view?.unmount();
    view = undefined;
});

describe('CardsSendAmountForm', () => {
    it('shows the withdrawals left today and sends the account USDT straight to the recipient', async () => {
        const container = await render({ token: token(), to: RECIPIENT, amount: '10' });
        expect(container.textContent).toContain('Withdrawals left today');
        expect(container.textContent).toContain('3/5');
        expect(container.textContent).toContain('10 USDT');

        await submit(container);
        expect(mocks.mutateAsync).toHaveBeenCalledWith({ usd: '10', toAddress: RECIPIENT, destination: undefined });
        expect(mocks.navigate).toHaveBeenCalledWith(
            expect.objectContaining({ to: '/send/success', state: expect.objectContaining({ hash: '0xhash' }) }),
        );
    });

    it('relays any other token in the same withdrawal, priced by its quote', async () => {
        const USDC = '0x3c499c542cef5e3811e1192ce70d8cc03d5c3359';
        mocks.prepare.mockImplementation(async (request: { tokenAddress?: string }) =>
            request.tokenAddress
                ? { quote: { toToken: { tokenSymbol: 'USDC' }, minReceiveAmount: '9800000', toTokenAmount: '9900000' } }
                : { gasSponsorship: { remaining: 3, limit: 5 } },
        );
        mocks.mutateAsync.mockResolvedValue({ status: 'success', hash: '0xrelay', received: '9.8' });
        const container = await render({
            token: token({ chainId: 137, id: USDC, symbol: 'USDC', decimals: 6 }),
            to: RECIPIENT,
            amount: '10',
        });

        await submit(container);
        expect(mocks.mutateAsync).toHaveBeenCalledWith({
            usd: '10',
            toAddress: RECIPIENT,
            destination: { chainId: 137, tokenAddress: USDC, decimals: 6 },
        });
    });

    it('refuses to send once today’s withdrawals are used up and points to support', async () => {
        mocks.prepare.mockRejectedValue(new RenaissApiError('limit', 2720));
        const container = await render({ token: token(), to: RECIPIENT, amount: '10' });

        expect(container.querySelector('[role="alert"]')?.textContent).toContain('Withdrawal limit reached');
        expect(container.textContent).toContain('Open Telegram');
        const confirm = container.querySelector<HTMLButtonElement>('button[type="submit"]');
        expect(confirm?.disabled).toBe(true);

        await submit(container);
        expect(mocks.mutateAsync).not.toHaveBeenCalled();
    });

    it('shows the limit toast when the submit itself answers 2720', async () => {
        mocks.mutateAsync.mockRejectedValue(new RenaissApiError('limit', 2720));
        const container = await render({ token: token(), to: RECIPIENT, amount: '10' });

        await submit(container);
        expect(mocks.limitToast).toHaveBeenCalledTimes(1);
        expect(mocks.navigate).not.toHaveBeenCalled();
    });

    it('stays quiet on a dismissed PIN prompt and reports other failures in place', async () => {
        mocks.mutateAsync.mockRejectedValueOnce(new UserRejectionError('cancelled'));
        const container = await render({ token: token(), to: RECIPIENT, amount: '10' });
        await submit(container);
        expect(mocks.enqueueError).not.toHaveBeenCalled();

        mocks.mutateAsync.mockRejectedValueOnce(new Error('boom'));
        await submit(container);
        expect(mocks.enqueueError).toHaveBeenCalledTimes(1);
        expect(mocks.navigate).not.toHaveBeenCalled();
    });

    it('will not send to the Cards account itself', async () => {
        const container = await render({ token: token(), to: HOSTED, amount: '10' });
        expect(container.textContent).toContain('You can’t withdraw to your Cards account itself.');
        expect(container.querySelector<HTMLButtonElement>('button[type="submit"]')?.disabled).toBe(true);
    });
});

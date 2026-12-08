/// @vitest-environment jsdom

import { NetworkType } from '@dimensiondev/enums';
import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { RoutePath } from '#/components/SendTransactionModal/types.js';
import type { Token } from '#/providers/types/Transfer.js';

const mocks = vi.hoisted(() => ({
    navigate: vi.fn(),
    routerNavigate: vi.fn(),
    setToken: vi.fn(),
    setDraft: vi.fn(),
    setValue: vi.fn(),
    getValues: vi.fn(() => ''),
    tokens: [] as Token[],
    account: 'tokens' as 'tokens' | 'predictions' | 'perps' | undefined,
}));

vi.mock('@tanstack/react-router', () => ({
    createFileRoute: () => (options: { component: React.ComponentType }) => ({
        ...options,
        useSearch: () => ({}),
    }),
    useNavigate: () => mocks.navigate,
    useRouter: () => ({ navigate: mocks.routerNavigate }),
}));

vi.mock('react-hook-form', () => ({
    useFormContext: () => ({
        setValue: mocks.setValue,
        getValues: mocks.getValues,
    }),
}));

vi.mock('#/components/NavigationBar.js', () => ({
    NavigationBar: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));

vi.mock('#/components/FlowStepper.js', () => ({
    FlowStepper: () => null,
}));

vi.mock('#/components/TokenIcon.js', () => ({
    TokenIcon: () => null,
}));

vi.mock('#/components/SendTransactionModal/types.js', async (importOriginal) => ({
    ...(await importOriginal<typeof import('#/components/SendTransactionModal/types.js')>()),
    useSendStepSearch: () => ({ account: mocks.account }),
    useSendToken: () => ({
        account: mocks.account,
        setToken: mocks.setToken,
        setDraft: mocks.setDraft,
    }),
}));

vi.mock('#/hooks/useSendAccountTokens.js', () => ({
    useSendAccountTokens: () => ({ data: mocks.tokens, isLoading: false }),
}));

import { Route } from '#/routes/send.tokens.js';

i18n.load('en', {});
i18n.activate('en');

function makeToken(symbol: string, chainId: number, usdValue = 10): Token {
    return {
        chainId,
        balance: '10',
        usdValue,
        chain: chainId === 1 ? 'ethereum' : 'base',
        networkType: NetworkType.Ethereum,
        custom: false,
        amount: 10,
        decimals: 18,
        displaySymbol: symbol,
        id: `0x${symbol.toLowerCase()}-${chainId}`,
        isCore: false,
        isVerified: true,
        isWallet: false,
        logoUrl: '',
        name: `${symbol} Name`,
        optimizedSymbol: symbol,
        price: 1,
        price24hChange: 0,
        protocolId: '',
        rawAmount: '0',
        rawAmountHexStr: '0x0',
        symbol,
        timeAt: 0,
    };
}

const reactTestEnvironment = globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean };

let container: HTMLDivElement;
let root: Root;

beforeAll(() => {
    reactTestEnvironment.IS_REACT_ACT_ENVIRONMENT = true;
});

afterAll(() => {
    reactTestEnvironment.IS_REACT_ACT_ENVIRONMENT = false;
});

beforeEach(() => {
    vi.clearAllMocks();
    mocks.account = 'tokens';
    mocks.getValues.mockReturnValue('');
    container = document.createElement('div');
    document.body.append(container);
    root = createRoot(container);
});

afterEach(() => {
    act(() => root.unmount());
    container.remove();
});

async function renderPage() {
    const Component = (Route as unknown as { component: React.ComponentType }).component;
    await act(async () => {
        root.render(
            <I18nProvider i18n={i18n}>
                <Component />
            </I18nProvider>,
        );
    });
}

describe('SelectTokenPage (/send/tokens)', () => {
    it('selects the only chain and jumps straight to Recipients for a single-chain token', async () => {
        const arb = makeToken('ARB', 42161, 20);
        mocks.tokens = [arb];

        await renderPage();

        const row = Array.from(container.querySelectorAll('button')).find((b) => b.textContent?.includes('ARB'));
        expect(row).toBeDefined();

        await act(async () => {
            row?.click();
        });

        expect(mocks.setDraft).toHaveBeenCalledOnce();
        expect(mocks.setToken).toHaveBeenCalledExactlyOnceWith(arb);
        expect(mocks.setValue).toHaveBeenCalledWith('token', arb);
        expect(mocks.routerNavigate).toHaveBeenCalledExactlyOnceWith({
            to: RoutePath.SearchRecipients,
            search: { account: 'tokens' },
        });
    });

    it('goes to Select Network when the picked token has multiple chains', async () => {
        mocks.tokens = [makeToken('USDC', 1, 20), makeToken('USDC', 8453, 15)];

        await renderPage();

        const row = Array.from(container.querySelectorAll('button')).find((b) => b.textContent?.includes('USDC'));
        expect(row).toBeDefined();

        await act(async () => {
            row?.click();
        });

        expect(mocks.setDraft).toHaveBeenCalledOnce();
        expect(mocks.setToken).not.toHaveBeenCalled();
        expect(mocks.routerNavigate).toHaveBeenCalledExactlyOnceWith({
            to: RoutePath.SelectNetwork,
            search: { account: 'tokens' },
        });
    });
});

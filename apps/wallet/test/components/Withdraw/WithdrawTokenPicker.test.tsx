/// @vitest-environment jsdom

import { NetworkType } from '@dimensiondev/enums';
import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { WithdrawTokenPicker } from '#/components/Withdraw/WithdrawTokenPicker.js';
import type { NormalizedWithdrawTokenGroup } from '#/helpers/polymarketWithdrawTokens.js';

const mocks = vi.hoisted(() => ({
    queryState: {
        data: [] as NormalizedWithdrawTokenGroup[],
        isLoading: false,
        isError: false,
        refetch: vi.fn(),
    },
    tokenIconProps: [] as Array<Record<string, unknown>>,
}));

vi.mock('@tanstack/react-query', () => ({
    useQuery: () => mocks.queryState,
}));
vi.mock('#/components/ChainIcon.js', () => ({
    ChainIcon: ({ chainId }: { chainId: number }) => <span data-chain-icon={chainId} />,
}));
vi.mock('#/components/LoadingPanel.js', () => ({
    LoadingPanel: () => <div data-testid="loading" />,
}));
vi.mock('#/components/NavigationBar.js', () => ({
    NavigationBar: ({ children, onBack }: { children: React.ReactNode; onBack?: () => void }) => (
        <header>
            <button type="button" aria-label="Back" onClick={onBack}>
                Back
            </button>
            <span>{children}</span>
        </header>
    ),
}));
vi.mock('#/components/TokenIcon.js', () => ({
    TokenIcon: (props: Record<string, unknown>) => {
        mocks.tokenIconProps.push(props);
        return <span data-token-icon={String(props.symbol)} />;
    },
}));
vi.mock('#/queries/firefly/getPolymarketWithdrawSupportedTokensQueryOptions.js', () => ({
    getPolymarketWithdrawSupportedTokenGroupsQueryOptions: () => ({ queryKey: ['test'] }),
}));

const GROUPS: NormalizedWithdrawTokenGroup[] = [
    {
        key: 'USDC:1:0xa0b8',
        tokenSymbol: 'USDC',
        tokenName: 'USD Coin',
        tokenIcon: 'usdc.png',
        networks: [
            {
                chain_id: 1,
                chain_name: 'Ethereum',
                token_address: '0xa0b8',
                token_symbol: 'USDC',
                token_name: 'USD Coin',
                min_checkout_usd: 10,
                token_icon: 'usdc.png',
                token_decimals: 6,
            },
            {
                chain_id: 101,
                chain_name: 'Solana',
                token_address: 'EPjF',
                token_symbol: 'USDC',
                token_name: 'USD Coin',
                min_checkout_usd: 3,
                token_icon: 'usdc.png',
                token_decimals: 6,
            },
        ],
    },
    {
        key: 'USDG:4663:0x5fc5',
        tokenSymbol: 'USDG',
        tokenName: 'Global Dollar',
        tokenIcon: 'usdg.png',
        networks: [
            {
                chain_id: 4663,
                chain_name: 'Robinhood',
                token_address: '0x5fc5',
                token_symbol: 'USDG',
                token_name: 'Global Dollar',
                min_checkout_usd: 3,
                token_icon: 'usdg.png',
                token_decimals: 6,
            },
        ],
    },
    {
        key: 'sol:101:1111',
        tokenSymbol: 'SOL',
        tokenName: 'SOL',
        tokenIcon: 'sol.png',
        networks: [
            {
                chain_id: 101,
                chain_name: 'Solana',
                token_address: '11111111111111111111111111111111',
                token_symbol: 'SOL',
                token_name: 'SOL',
                min_checkout_usd: 3,
                token_icon: 'sol.png',
                token_decimals: 9,
            },
        ],
    },
];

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
    mocks.tokenIconProps = [];
    mocks.queryState = { data: GROUPS, isLoading: false, isError: false, refetch: vi.fn() };
    container = document.createElement('div');
    document.body.append(container);
    root = createRoot(container);
});

afterEach(() => {
    act(() => root.unmount());
    container.remove();
});

function setSearchValue(input: HTMLInputElement, value: string) {
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!;
    setter.call(input, value);
    input.dispatchEvent(new Event('input', { bubbles: true }));
}

describe('WithdrawTokenPicker', () => {
    it('renders grouped tokens in backend order with Multichain tag, single-chain badges, and Min labels', async () => {
        const onSelect = vi.fn();
        const onBack = vi.fn();

        await act(async () => {
            root.render(
                <I18nProvider i18n={i18n}>
                    <WithdrawTokenPicker onSelect={onSelect} onBack={onBack} />
                </I18nProvider>,
            );
        });

        expect(container.textContent).not.toContain('Your tokens');
        expect(container.textContent).not.toContain('Recent');
        expect(container.textContent).not.toContain('Trendings');
        expect(container.querySelector('[data-chain-id="all"]')).toBeNull();

        const rows = Array.from(container.querySelectorAll('button')).slice(1);
        expect(rows).toHaveLength(3);
        expect(rows[0].textContent).toContain('USDC');
        expect(rows[0].textContent).toContain('Multichain');
        expect(rows[0].textContent).not.toContain('Min:');
        expect(rows[1].textContent).toContain('USDG');
        expect(rows[1].textContent).toContain('Min: $3');
        expect(rows[1].textContent).not.toContain('Multichain');

        const solIcon = mocks.tokenIconProps.find((props) => props.symbol === 'SOL');
        expect(solIcon?.networkType).toBe(NetworkType.Solana);
        expect(solIcon?.chainId).toBe(101);
        const usdcIcon = mocks.tokenIconProps.find((props) => props.symbol === 'USDC');
        expect(usdcIcon?.chainId).toBeUndefined();

        // Single-network token selects directly.
        await act(async () => {
            rows[1].click();
        });
        expect(onSelect).toHaveBeenCalledWith({ address: '0x5fc5', chainId: 4663 });

        // Top-level back calls onBack.
        await act(async () => {
            container.querySelector<HTMLButtonElement>('button[aria-label="Back"]')?.click();
        });
        expect(onBack).toHaveBeenCalledOnce();
    });

    it('drills into Select Network for multichain groups, returns to token list on Back, and filters locally', async () => {
        const onSelect = vi.fn();
        const onBack = vi.fn();

        await act(async () => {
            root.render(
                <I18nProvider i18n={i18n}>
                    <WithdrawTokenPicker onSelect={onSelect} onBack={onBack} />
                </I18nProvider>,
            );
        });

        // Open USDC network step.
        await act(async () => {
            Array.from(container.querySelectorAll('button'))[1].click();
        });

        expect(container.querySelector('header')?.textContent).toContain('Select Network');
        const netRows = Array.from(container.querySelectorAll('button')).slice(1);
        expect(netRows).toHaveLength(2);
        expect(netRows[0].textContent).toContain('Ethereum');
        expect(netRows[0].textContent).toContain('Min: $10');
        expect(netRows[1].textContent).toContain('Solana');
        expect(netRows[1].textContent).toContain('Min: $3');

        // Back from network step returns to Select Token without exiting.
        await act(async () => {
            container.querySelector<HTMLButtonElement>('button[aria-label="Back"]')?.click();
        });
        expect(onBack).not.toHaveBeenCalled();
        expect(container.querySelector('header')?.textContent).toContain('Select Token');

        // Local search filters by symbol.
        const input = container.querySelector<HTMLInputElement>('input[type="search"]')!;
        await act(async () => {
            setSearchValue(input, 'usdc');
        });
        expect(Array.from(container.querySelectorAll('button')).slice(1)).toHaveLength(1);

        // Pick Solana USDC from the network step.
        await act(async () => {
            Array.from(container.querySelectorAll('button'))[1].click();
        });
        await act(async () => {
            Array.from(container.querySelectorAll('button'))[2].click();
        });
        expect(onSelect).toHaveBeenCalledWith({ address: 'EPjF', chainId: 101 });
    });
});

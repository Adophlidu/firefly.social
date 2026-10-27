/// @vitest-environment jsdom

import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { type AccountPickerOption, QuickActions } from '#/components/FireflyWallet/QuickActions.js';

/**
 * The Send quick action must open the account picker for every account
 * (the user picks the withdraw source), ordered by USD descending.
 */

interface RecordedSheet {
    open: boolean;
    title: unknown;
    options: AccountPickerOption[];
}

const mocks = vi.hoisted(() => ({
    navigate: vi.fn(),
    openDeposit: vi.fn(),
    openSend: vi.fn(),
    openTransfer: vi.fn(),
    telemetry: vi.fn(),
    perAccount: { tokens: 1, predictions: 100, perps: 10 },
    sheets: [] as RecordedSheet[],
}));

vi.mock('@tanstack/react-router', () => ({ useNavigate: () => mocks.navigate }));
vi.mock('#/helpers/swap/swapAnalytics.js', () => ({
    captureWalletTelemetryEvent: mocks.telemetry,
    WalletTelemetryEventId: { WALLET_SEND_CLICK: 'wallet_send_click', WALLET_SWAP_CLICK: 'wallet_swap_click' },
}));
vi.mock('#/hooks/useAccountActions.js', () => ({
    useAccountActions: () => ({
        openDeposit: mocks.openDeposit,
        openSend: mocks.openSend,
        openTransfer: mocks.openTransfer,
    }),
}));
vi.mock('#/hooks/useTotalPortfolioValue.js', () => ({
    useTotalPortfolioValue: () => ({ perAccount: mocks.perAccount }),
}));
vi.mock('#/store/swap/swapState.js', () => ({ resetSwapWalletContext: {} }));
vi.mock('#/components/FireflyWallet/AccountPickerSheet.js', () => ({
    AccountPickerSheet: ({
        open,
        title,
        options,
        onSelect,
        onClose,
    }: {
        open: boolean;
        title: unknown;
        options: AccountPickerOption[];
        onSelect: (account: 'tokens' | 'predictions' | 'perps') => void;
        onClose: () => void;
    }) => {
        mocks.sheets.push({ open, title, options });
        return open
            ? createElement(
                  'div',
                  null,
                  options.map((option) =>
                      createElement(
                          'button',
                          {
                              key: option.account,
                              type: 'button',
                              'data-account': option.account,
                              onClick: () => {
                                  onSelect(option.account);
                                  onClose();
                              },
                          },
                          option.label,
                      ),
                  ),
              )
            : null;
    },
}));

/** The source text of a `<Trans>` title. */
function text(node: unknown): string {
    const props = (node as { props?: { message?: string; id?: string } } | null)?.props;
    return props?.message ?? props?.id ?? String(node);
}

let container: HTMLElement;
let root: Root;
const reactTestEnvironment = globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean };

async function render() {
    await act(async () => {
        root.render(createElement(I18nProvider, { i18n }, createElement(QuickActions)));
    });
}

function quickAction(label: string): HTMLButtonElement {
    const button = [...container.querySelectorAll('button')].find((b) => b.textContent === label);
    if (!button) throw new Error(`No quick action labeled "${label}"`);
    return button as HTMLButtonElement;
}

function sheet(): RecordedSheet {
    const last = mocks.sheets.at(-1);
    if (!last) throw new Error('The picker sheet never rendered');
    return last;
}

function accountRow(account: string): HTMLButtonElement {
    const row = container.querySelector<HTMLButtonElement>(`[data-account="${account}"]`);
    if (!row) throw new Error(`No picker row for ${account}`);
    return row;
}

beforeAll(() => {
    reactTestEnvironment.IS_REACT_ACT_ENVIRONMENT = true;
    i18n.load('en', {});
    i18n.activate('en');
});

afterAll(() => {
    reactTestEnvironment.IS_REACT_ACT_ENVIRONMENT = false;
});

beforeEach(() => {
    mocks.sheets.length = 0;
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
});

afterEach(() => {
    root.unmount();
    container.remove();
});

describe('QuickActions', () => {
    it('opens the withdraw-account picker on Send instead of jumping to token selection', async () => {
        await render();
        expect(sheet().open).toBe(false);

        await act(async () => {
            quickAction('Send').click();
        });

        expect(sheet().open).toBe(true);
        expect(text(sheet().title)).toBe('Select Withdraw Account');
        expect(mocks.openSend).not.toHaveBeenCalled();
    });

    it('orders the Send rows by account value, USD descending', async () => {
        await render();
        await act(async () => {
            quickAction('Send').click();
        });

        expect(sheet().options.map((option) => option.account)).toEqual(['predictions', 'perps', 'tokens']);
    });

    it('starts a send from the picked account', async () => {
        await render();
        await act(async () => {
            quickAction('Send').click();
        });
        await act(async () => {
            accountRow('predictions').click();
        });

        expect(mocks.openSend).toHaveBeenCalledWith('predictions');
        expect(sheet().open).toBe(false);
    });

    it('keeps the Deposit picker in the fixed account order with its own title', async () => {
        await render();
        await act(async () => {
            quickAction('Deposit').click();
        });

        expect(sheet().open).toBe(true);
        expect(text(sheet().title)).toBe('Select Deposit Account');
        expect(sheet().options.map((option) => option.account)).toEqual(['tokens', 'predictions', 'perps']);

        await act(async () => {
            accountRow('tokens').click();
        });
        expect(mocks.openDeposit).toHaveBeenCalledWith('tokens');
    });
});

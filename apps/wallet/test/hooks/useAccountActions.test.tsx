/// @vitest-environment jsdom

import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { WalletTelemetryEventId } from '#/helpers/swap/swapAnalytics.js';
import { useAccountActions } from '#/hooks/useAccountActions.js';

const mocks = vi.hoisted(() => ({
    navigate: vi.fn(),
    capture: vi.fn(),
    cardsAccountReady: true,
}));

vi.mock('@tanstack/react-router', () => ({ useNavigate: () => mocks.navigate }));
vi.mock('#/hooks/useTotalPortfolioValue.js', () => ({ useTotalPortfolioValue: () => ({ perAccount: {} }) }));
vi.mock('#/helpers/cards/isCardsEnabled.js', () => ({ isCardsEnabled: () => true }));
vi.mock('#/hooks/cards/useRenaissAccount.js', () => ({
    useRenaissAccount: () => ({ isReady: mocks.cardsAccountReady }),
}));
vi.mock('#/helpers/swap/swapAnalytics.js', async (importOriginal) => ({
    ...(await importOriginal<typeof import('#/helpers/swap/swapAnalytics.js')>()),
    captureWalletTelemetryEvent: mocks.capture,
}));

let actions: ReturnType<typeof useAccountActions>;
let root: Root;
let container: HTMLDivElement;

function Harness() {
    actions = useAccountActions();
    return null;
}

beforeAll(() => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
});

afterAll(() => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = false;
});

beforeEach(async () => {
    container = document.createElement('div');
    root = createRoot(container);
    await act(async () => root.render(createElement(Harness)));
});

afterEach(() => {
    act(() => root.unmount());
    vi.clearAllMocks();
});

describe('useAccountActions openDeposit (FW-8222)', () => {
    it('opens Transfer as Tokens → Cards for the Cards account and reports the click', () => {
        actions.openDeposit('cards');
        expect(mocks.navigate).toHaveBeenCalledWith({ to: '/transfer', search: { from: 'tokens', to: 'cards' } });
        expect(mocks.capture).toHaveBeenCalledWith(WalletTelemetryEventId.CARDS_DEPOSIT_CLICK, {});
    });

    it('lands on the Cards page, whose guard offers Connect, while there is no Cards account yet', async () => {
        mocks.cardsAccountReady = false;
        await act(async () => root.render(createElement(Harness)));
        actions.openDeposit('cards');
        expect(mocks.navigate).toHaveBeenCalledWith({ to: '/cards' });
        expect(mocks.capture).toHaveBeenCalledWith(WalletTelemetryEventId.CARDS_DEPOSIT_CLICK, {});
        mocks.cardsAccountReady = true;
    });

    it('keeps the deposit flow for the other accounts', () => {
        actions.openDeposit('predictions');
        expect(mocks.navigate).toHaveBeenCalledWith({ to: '/deposit', search: { account: 'predictions' } });
        expect(mocks.capture).not.toHaveBeenCalled();
    });
});

describe('useAccountActions openTransfer (FW-8222)', () => {
    it('opens Transfer from the Cards page as Cards → Tokens anchored on Cards', () => {
        actions.openTransfer('cards');
        expect(mocks.navigate).toHaveBeenCalledWith({
            to: '/transfer',
            search: { from: 'cards', to: 'tokens', anchor: 'cards' },
        });
    });

    it('leaves Cards out of the default pair while there is no Cards account yet', async () => {
        mocks.cardsAccountReady = false;
        await act(async () => root.render(createElement(Harness)));
        actions.openTransfer();
        const [{ search }] = mocks.navigate.mock.calls.at(-1) as [{ search: { from: string; to: string } }];
        expect([search.from, search.to]).not.toContain('cards');
        mocks.cardsAccountReady = true;
    });
});

describe('useAccountActions openSend (FW-8222)', () => {
    it('opens the unified Send flow for the Cards account like the other sub-accounts', () => {
        actions.openSend('cards');
        expect(mocks.navigate).toHaveBeenCalledWith({ to: '/send/tokens', search: { account: 'cards' } });
    });

    it('keeps the tokens account without an account param', () => {
        actions.openSend('tokens');
        expect(mocks.navigate).toHaveBeenCalledWith({ to: '/send/tokens', search: undefined });
    });
});

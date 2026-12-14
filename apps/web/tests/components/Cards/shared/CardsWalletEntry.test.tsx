/// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { CardsWalletEntry } from '#/components/Cards/shared/CardsWalletEntry.js';
import { EventId } from '#/providers/types/Telemetry.js';

const mocks = vi.hoisted(() => ({
    account: { isLoggedIn: true, isReady: true, isSuccess: true },
    connect: vi.fn(),
    connecting: false,
    openWallet: vi.fn(),
    openLogin: vi.fn(),
    capture: vi.fn(),
    session: { profileId: '1' } as object | null,
}));

vi.mock('@dimensiondev/ui/LoadingIcon', () => ({ LoadingIcon: () => <span role="status" /> }));
vi.mock('#/hooks/cards/useRenaissAccount.js', () => ({ useRenaissAccount: () => mocks.account }));
vi.mock('#/hooks/cards/useConnectCardsAccount.js', () => ({
    useConnectCardsAccount: () => ({ connect: mocks.connect, isConnecting: mocks.connecting }),
}));
vi.mock('#/hooks/cards/useCardsPortfolio.js', () => ({
    useCardsPortfolio: () => ({ portfolioText: '$0', cashText: '$0' }),
}));
vi.mock('#/hooks/useOpenFireflyWallet.js', () => ({ useOpenFireflyWallet: () => mocks.openWallet }));
vi.mock('#/controllers/openLoginModal.js', () => ({ openLoginModalWithGuard: mocks.openLogin }));
vi.mock('#/providers/telemetry/captureCardsEvent.js', () => ({ captureCardsEvent: mocks.capture }));
vi.mock('#/helpers/waitForPrivyAuthorization.js', () => ({ waitForAuthorization: vi.fn() }));
vi.mock('#/store/useFireflyWalletStore.js', () => ({
    useFireflyWalletStore: { getState: () => ({ isAuthorized: true }) },
}));
vi.mock('#/store/useProfileStore/useFireflyProfileStore.js', () => ({
    useFireflyProfileStore: { getState: () => ({ currentProfileSession: mocks.session }) },
}));

function actionButton() {
    return screen.getByRole('button', { name: /Deposit|Connect/ });
}

beforeEach(() => {
    vi.clearAllMocks();
    mocks.account = { isLoggedIn: true, isReady: true, isSuccess: true };
    mocks.connecting = false;
    mocks.session = { profileId: '1' };
});

afterEach(cleanup);

describe('CardsWalletEntry', () => {
    test('Deposit opens the wallet Transfer Tokens → Cards with an account', async () => {
        render(<CardsWalletEntry />);
        expect(actionButton().textContent).toBe('Deposit');

        fireEvent.click(actionButton());
        expect(mocks.capture).toHaveBeenCalledWith(EventId.CARDS_DEPOSIT_CLICK, {});
        await waitFor(() => expect(mocks.openWallet).toHaveBeenCalledWith({ path: '/transfer?from=tokens&to=cards' }));
        expect(mocks.connect).not.toHaveBeenCalled();
    });

    test('reads Connect while signed in without an account, and creates it', () => {
        mocks.account = { isLoggedIn: true, isReady: false, isSuccess: true };
        render(<CardsWalletEntry />);
        expect(actionButton().textContent).toBe('Connect');

        fireEvent.click(actionButton());
        expect(mocks.connect).toHaveBeenCalledTimes(1);
        expect(mocks.openWallet).not.toHaveBeenCalled();
    });

    test('keeps Deposit until the account query has settled, and while signed out', () => {
        mocks.account = { isLoggedIn: true, isReady: false, isSuccess: false };
        const { rerender } = render(<CardsWalletEntry />);
        expect(actionButton().textContent).toBe('Deposit');

        mocks.account = { isLoggedIn: false, isReady: false, isSuccess: false };
        mocks.session = null;
        rerender(<CardsWalletEntry key="signed-out" />);
        expect(actionButton().textContent).toBe('Deposit');
        fireEvent.click(actionButton());
        expect(mocks.openLogin).toHaveBeenCalledTimes(1);
    });

    test('is busy while connecting', () => {
        mocks.account = { isLoggedIn: true, isReady: false, isSuccess: true };
        mocks.connecting = true;
        render(<CardsWalletEntry />);
        const button = screen.getByRole('button', { name: /Connecting/ });
        expect(button).toHaveProperty('disabled', true);
    });
});

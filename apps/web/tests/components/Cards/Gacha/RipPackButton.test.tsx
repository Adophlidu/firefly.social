/// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { RipPackButton } from '#/components/Cards/Gacha/RipPackButton.js';
import type { GachaPullPhase } from '#/hooks/cards/useGachaPullFlow.js';
import type { CardPack } from '@dimensiondev/renaiss/types';
import { PinCodeCancelledError } from '#/providers/firefly/cards/requestWalletPinCodeHash.js';
import { EventId } from '#/providers/types/Telemetry.js';

const mocks = vi.hoisted(() => ({
    account: {
        isLoggedIn: true,
        isReady: true,
        accountAddress: '0xsafe' as string | null,
        isPending: false,
    },
    cash: '100000000000000000000' as string | null,
    phase: 'idle' as GachaPullPhase,
    startPull: vi.fn(),
    ensureAccount: vi.fn(),
    connecting: false,
    openLogin: vi.fn(),
    openWallet: vi.fn(),
    capture: vi.fn(),
    enqueueError: vi.fn(),
}));

// SVG assets resolve to data URLs under Vitest; render a plain spinner instead.
vi.mock('@dimensiondev/ui/LoadingIcon', () => ({ LoadingIcon: () => <span role="status" /> }));
vi.mock('#/hooks/cards/useRenaissAccount.js', () => ({ useRenaissAccount: () => mocks.account }));
vi.mock('#/hooks/cards/useRenaissFunding.js', () => ({
    useRenaissFunding: () => ({ data: mocks.cash === null ? undefined : { balances: { safeUsdt: mocks.cash } } }),
}));
vi.mock('#/hooks/cards/useGachaPullFlow.js', () => ({
    useGachaPullFlow: () => ({
        phase: mocks.phase,
        progress: 0,
        result: null,
        error: null,
        isPulling: mocks.phase !== 'idle' && mocks.phase !== 'error' && mocks.phase !== 'result',
        startPull: mocks.startPull,
        skipVideo: vi.fn(),
        finishVideo: vi.fn(),
        closeResult: vi.fn(),
        ripAgain: vi.fn(),
    }),
}));
vi.mock('#/hooks/cards/useEnsureRenaissAccount.js', () => ({
    useEnsureRenaissAccount: () => ({ ensureAccount: mocks.ensureAccount, isPending: mocks.connecting }),
}));
vi.mock('#/helpers/enqueueMessage.js', () => ({ enqueueErrorMessage: mocks.enqueueError }));
vi.mock('#/hooks/useOpenFireflyWallet.js', () => ({ useOpenFireflyWallet: () => mocks.openWallet }));
vi.mock('#/controllers/openLoginModal.js', () => ({ openLoginModalWithGuard: mocks.openLogin }));
vi.mock('#/providers/telemetry/captureCardsEvent.js', () => ({ captureCardsEvent: mocks.capture }));
vi.mock('#/helpers/waitForPrivyAuthorization.js', () => ({ waitForAuthorization: vi.fn() }));
vi.mock('#/store/useFireflyWalletStore.js', () => ({
    useFireflyWalletStore: { getState: () => ({ isAuthorized: true }) },
}));

const PACK: CardPack = {
    id: 'pack-1',
    slug: 'summer',
    name: 'Summer',
    packType: 'v3',
    stage: 'active',
    description: '',
    author: '',
    priceInUsdt: '28000000000000000000',
    expectedValueInUsd: '3000',
    featuredCardFmvInUsd: null,
    packBannerVideoUrl: null,
    gachaMachineVideoUrl: null,
    gachaRippingPackAnimationVideoUrl: null,
    onChainPackId: '0x1',
    vendingMachineAddress: '0x2',
};

function button() {
    return screen.getByRole('button');
}

beforeEach(() => {
    vi.clearAllMocks();
    mocks.account = { isLoggedIn: true, isReady: true, accountAddress: '0xsafe', isPending: false };
    mocks.cash = '100000000000000000000';
    mocks.phase = 'idle';
    mocks.connecting = false;
    mocks.ensureAccount.mockResolvedValue(undefined);
});

afterEach(cleanup);

describe('RipPackButton', () => {
    test('rips for the total price', () => {
        render(<RipPackButton pack={PACK} quantity={1} />);
        expect(button().textContent).toBe('Rip a pack for $28');

        fireEvent.click(button());
        expect(mocks.capture).toHaveBeenCalledWith(EventId.CARDS_RIP_CLICK, { slug: 'summer', quantity: 1 });
        expect(mocks.startPull).toHaveBeenCalledTimes(1);
    });

    test('multiplies the price by the quantity and allows unknown balances', () => {
        mocks.cash = null;
        render(<RipPackButton pack={PACK} quantity={5} />);
        expect(button().textContent).toBe('Rip a pack for $140');
        expect(button()).not.toHaveProperty('disabled', true);
    });

    test('asks signed-out visitors to log in', () => {
        mocks.account = { isLoggedIn: false, isReady: false, accountAddress: null, isPending: false };
        render(<RipPackButton pack={PACK} quantity={1} />);
        expect(button().textContent).toBe('Log in to rip');

        fireEvent.click(button());
        expect(mocks.openLogin).toHaveBeenCalledTimes(1);
        expect(mocks.startPull).not.toHaveBeenCalled();
    });

    test('is sold out or coming soon outside the active stage', () => {
        const { rerender } = render(<RipPackButton pack={{ ...PACK, stage: 'soldout-or-restocking' }} quantity={1} />);
        expect(button().textContent).toBe('Sold Out');
        expect(button()).toHaveProperty('disabled', true);

        rerender(<RipPackButton pack={{ ...PACK, stage: 'countdown' }} quantity={1} />);
        expect(button().textContent).toBe('Coming soon');
        expect(button()).toHaveProperty('disabled', true);
    });

    test('opens Transfer Tokens → Cards when the balance is insufficient', async () => {
        mocks.cash = '27000000000000000000';
        render(<RipPackButton pack={PACK} quantity={1} />);
        expect(button().textContent).toBe('Insufficient Balance');

        fireEvent.click(button());
        expect(mocks.capture).toHaveBeenCalledWith(EventId.CARDS_DEPOSIT_CLICK, {});
        await waitFor(() => expect(mocks.openWallet).toHaveBeenCalledWith({ path: '/transfer?from=tokens&to=cards' }));
        expect(mocks.startPull).not.toHaveBeenCalled();
    });

    test('offers Connect while signed in without a Cards account, and creates it on click', async () => {
        mocks.account = { isLoggedIn: true, isReady: false, accountAddress: null, isPending: false };
        mocks.cash = '0';
        render(<RipPackButton pack={PACK} quantity={1} />);
        expect(button().textContent).toBe('Connect');
        expect(button()).not.toHaveProperty('disabled', true);

        fireEvent.click(button());
        await waitFor(() => expect(mocks.ensureAccount).toHaveBeenCalledTimes(1));
        expect(mocks.startPull).not.toHaveBeenCalled();
        expect(mocks.enqueueError).not.toHaveBeenCalled();
    });

    test('reports a failed Connect, but not a dismissed PIN prompt', async () => {
        mocks.account = { isLoggedIn: true, isReady: false, accountAddress: null, isPending: false };
        mocks.ensureAccount.mockRejectedValueOnce(new Error('boom'));
        render(<RipPackButton pack={PACK} quantity={1} />);

        fireEvent.click(button());
        await waitFor(() => expect(mocks.enqueueError).toHaveBeenCalledTimes(1));

        mocks.ensureAccount.mockRejectedValueOnce(new PinCodeCancelledError());
        fireEvent.click(button());
        await waitFor(() => expect(mocks.ensureAccount).toHaveBeenCalledTimes(2));
        expect(mocks.enqueueError).toHaveBeenCalledTimes(1);
    });

    test('waits for the account query before choosing Connect or Rip, and shows the setup while connecting', () => {
        mocks.account = { isLoggedIn: true, isReady: false, accountAddress: null, isPending: true };
        const { rerender } = render(<RipPackButton pack={PACK} quantity={1} />);
        expect(button().textContent).toContain('Rip a pack for $28');
        expect(button()).toHaveProperty('disabled', true);

        mocks.account = { isLoggedIn: true, isReady: false, accountAddress: null, isPending: false };
        mocks.connecting = true;
        rerender(<RipPackButton pack={{ ...PACK }} quantity={1} />);
        expect(button().textContent).toContain('Setting up your Cards account…');
        expect(button()).toHaveProperty('disabled', true);
    });

    test('shows the busy labels while setting up and opening', () => {
        mocks.phase = 'ensuring-account';
        const { rerender } = render(<RipPackButton pack={PACK} quantity={1} />);
        expect(button().textContent).toContain('Setting up your Cards account…');
        expect(button()).toHaveProperty('disabled', true);

        mocks.phase = 'authorizing';
        // A new pack object gets past `memo` so the mocked phase is read again.
        rerender(<RipPackButton pack={{ ...PACK }} quantity={1} />);
        expect(button().textContent).toContain('Confirm in your wallet…');
        expect(button()).toHaveProperty('disabled', true);

        mocks.phase = 'pulling';
        rerender(<RipPackButton pack={{ ...PACK, id: 'pack-2' }} quantity={1} />);
        expect(button().textContent).toContain('Opening the pack...');
        expect(button()).toHaveProperty('disabled', true);
    });

    test('shows that a pull with an unknown outcome is being checked', () => {
        mocks.phase = 'recovering';
        render(<RipPackButton pack={PACK} quantity={1} />);
        expect(button().textContent).toContain('Checking your pull…');
        expect(button()).toHaveProperty('disabled', true);

        fireEvent.click(button());
        expect(mocks.startPull).not.toHaveBeenCalled();
    });
});

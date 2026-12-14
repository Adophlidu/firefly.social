'use client';

import type { GachaQuantity } from '@dimensiondev/renaiss/constants';
import { formatUsd } from '@dimensiondev/renaiss/formatUsdCents';
import { usdtBaseUnitsToUsd } from '@dimensiondev/renaiss/formatUsdtBaseUnits';
import type { CardPack, CardPackTier } from '@dimensiondev/renaiss/types';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { cn } from '@dimensiondev/utils/cn';
import { Trans } from '@lingui/react/macro';
import { BigNumber } from 'bignumber.js';
import { memo, type ReactNode, useCallback } from 'react';

import { CARDS_DEPOSIT_WALLET_PATH } from '#/constants/cards.js';
import { openLoginModalWithGuard } from '#/controllers/openLoginModal.js';
import { waitForAuthorization } from '#/helpers/waitForPrivyAuthorization.js';
import { useConnectCardsAccount } from '#/hooks/cards/useConnectCardsAccount.js';
import { useGachaPullFlow } from '#/hooks/cards/useGachaPullFlow.js';
import { useRenaissAccount } from '#/hooks/cards/useRenaissAccount.js';
import { useRenaissFunding } from '#/hooks/cards/useRenaissFunding.js';
import { useOpenFireflyWallet } from '#/hooks/useOpenFireflyWallet.js';
import { captureCardsEvent } from '#/providers/telemetry/captureCardsEvent.js';
import { EventId } from '#/providers/types/Telemetry.js';
import { useFireflyWalletStore } from '#/store/useFireflyWalletStore.js';

export interface RipPackButtonProps {
    pack: CardPack & { tiers?: CardPackTier[] };
    quantity: GachaQuantity;
    className?: string;
}

type ButtonState =
    | 'login'
    | 'coming-soon'
    | 'sold-out'
    | 'loading-account'
    | 'connect'
    | 'setting-up'
    | 'confirming'
    | 'opening'
    | 'checking'
    | 'insufficient'
    | 'ready';

/** Whether the account's cash (18-decimal base units) cannot pay `quantity` pulls; `false` while unknown. */
function isBalanceInsufficient(cash: string | null | undefined, priceInUsdt: string, quantity: number) {
    if (cash === null || cash === undefined) return false;
    const balance = new BigNumber(cash);
    const total = new BigNumber(priceInUsdt).times(quantity);
    return balance.isFinite() && total.isFinite() && balance.lt(total);
}

/**
 * The pack's rip CTA: starts the pull flow and shows its state. The flow itself (rip animation,
 * result and buyback modals) runs in `useGachaFlowStore` / `GachaFlowHost` and survives this button
 * unmounting. States: log in → sold out / coming soon → `Connect` (signed in without a Cards
 * account: creates it, with the payment PIN, like the app's Connect step) → setting up the
 * account → confirming the payment PIN in the wallet → opening → checking a pull with an unknown
 * outcome → insufficient balance (opens Transfer Tokens → Cards) → `Rip a pack for $X`.
 */
export const RipPackButton = memo(function RipPackButton({ pack, quantity, className }: RipPackButtonProps) {
    const { isLoggedIn, isReady, accountAddress, isPending: isAccountPending } = useRenaissAccount();
    const funding = useRenaissFunding(isReady ? accountAddress : null);
    const flow = useGachaPullFlow({ pack, quantity });
    const { connect, isConnecting } = useConnectCardsAccount();
    const openFireflyWallet = useOpenFireflyWallet();

    const priceLabel = formatUsd(usdtBaseUnitsToUsd(pack.priceInUsdt)?.times(quantity));
    const insufficient = isReady && isBalanceInsufficient(funding.data?.balances.safeUsdt, pack.priceInUsdt, quantity);

    const state: ButtonState = (() => {
        if (flow.phase === 'ensuring-account' || isConnecting) return 'setting-up';
        if (flow.phase === 'authorizing') return 'confirming';
        if (flow.phase === 'pulling' || flow.phase === 'rip-video' || flow.phase === 'result') return 'opening';
        if (flow.phase === 'recovering') return 'checking';
        if (!isLoggedIn) return 'login';
        if (pack.stage === 'countdown') return 'coming-soon';
        if (pack.stage !== 'active') return 'sold-out';
        // The account query settles before the button commits to Connect or Rip.
        if (!isReady) return isAccountPending ? 'loading-account' : 'connect';
        if (insufficient) return 'insufficient';
        return 'ready';
    })();

    const openDeposit = useCallback(async () => {
        captureCardsEvent(EventId.CARDS_DEPOSIT_CLICK, {});
        if (!useFireflyWalletStore.getState().isAuthorized) await waitForAuthorization();
        openFireflyWallet({ path: CARDS_DEPOSIT_WALLET_PATH });
    }, [openFireflyWallet]);

    const onClick = () => {
        switch (state) {
            case 'login':
                openLoginModalWithGuard();
                return;
            case 'connect':
                void connect();
                return;
            case 'insufficient':
                void openDeposit();
                return;
            case 'ready':
                captureCardsEvent(EventId.CARDS_RIP_CLICK, { slug: pack.slug, quantity });
                void flow.startPull();
                return;
            default:
                return;
        }
    };

    const labels: Record<ButtonState, ReactNode> = {
        login: <Trans>Log in to rip</Trans>,
        'coming-soon': <Trans>Coming soon</Trans>,
        'sold-out': <Trans>Sold Out</Trans>,
        'loading-account': <Trans>Rip a pack for {priceLabel}</Trans>,
        connect: <Trans>Connect</Trans>,
        'setting-up': <Trans>Setting up your Cards account…</Trans>,
        confirming: <Trans>Confirm in your wallet…</Trans>,
        opening: <Trans>Opening the pack...</Trans>,
        checking: <Trans>Checking your pull…</Trans>,
        insufficient: <Trans>Insufficient Balance</Trans>,
        ready: <Trans>Rip a pack for {priceLabel}</Trans>,
    };

    const busy =
        state === 'loading-account' ||
        state === 'setting-up' ||
        state === 'confirming' ||
        state === 'opening' ||
        state === 'checking';
    const disabled = busy || state === 'coming-soon' || state === 'sold-out';
    const muted = disabled || state === 'insufficient';

    return (
        <button
            type="button"
            disabled={disabled}
            aria-busy={busy}
            className={cn(
                'flex h-[52px] w-full items-center justify-center gap-2 rounded-full px-6 text-base font-medium leading-6 transition-opacity',
                muted ? 'bg-bg text-third' : 'bg-gradient-to-r from-[#6B56D6] to-[#EC4E9D] text-white hover:opacity-90',
                disabled ? 'cursor-not-allowed' : 'cursor-pointer',
                className,
            )}
            onClick={onClick}
        >
            {busy ? <LoadingIcon size={18} /> : null}
            <span className="truncate">{labels[state]}</span>
        </button>
    );
});

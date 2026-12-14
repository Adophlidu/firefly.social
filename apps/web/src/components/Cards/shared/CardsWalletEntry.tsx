'use client';

import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { Trans } from '@lingui/react/macro';
import { memo, type ReactNode, useCallback } from 'react';

import { CARDS_DEPOSIT_WALLET_PATH, CARDS_WALLET_PATH } from '#/constants/cards.js';
import { openLoginModalWithGuard } from '#/controllers/openLoginModal.js';
import { waitForAuthorization } from '#/helpers/waitForPrivyAuthorization.js';
import { useCardsPortfolio } from '#/hooks/cards/useCardsPortfolio.js';
import { useConnectCardsAccount } from '#/hooks/cards/useConnectCardsAccount.js';
import { useRenaissAccount } from '#/hooks/cards/useRenaissAccount.js';
import { useOpenFireflyWallet } from '#/hooks/useOpenFireflyWallet.js';
import { captureCardsEvent } from '#/providers/telemetry/captureCardsEvent.js';
import { EventId } from '#/providers/types/Telemetry.js';
import { useFireflyWalletStore } from '#/store/useFireflyWalletStore.js';
import { useFireflyProfileStore } from '#/store/useProfileStore/useFireflyProfileStore.js';

interface MetricButtonProps {
    label: ReactNode;
    value: string;
    onClick: () => void;
}

function MetricButton({ label, value, onClick }: MetricButtonProps) {
    return (
        <button
            type="button"
            className="flex h-11 flex-col items-end justify-center rounded-lg px-2 transition-colors hover:bg-bg"
            onClick={onClick}
        >
            <span className="text-xs leading-4 text-third">{label}</span>
            <span className="text-sm font-semibold leading-5 text-highlight">{value}</span>
        </button>
    );
}

/**
 * Portfolio / Cash metrics and the Deposit button; each opens the Cards pages of the Firefly Wallet.
 * Signed in without a Cards account, the button reads `Connect` and creates the account instead
 * (the same step as the rip button). The metrics refresh when the wallet reports a deposit,
 * withdrawal or transfer (`IframeBridge` mounts the listener).
 */
export const CardsWalletEntry = memo(function CardsWalletEntry() {
    const openFireflyWallet = useOpenFireflyWallet();
    const { portfolioText, cashText } = useCardsPortfolio();
    const { isLoggedIn, isReady, isSuccess: isAccountResolved } = useRenaissAccount();
    const { connect, isConnecting } = useConnectCardsAccount();
    const showConnect = isLoggedIn && isAccountResolved && !isReady;

    const openCardsWallet = useCallback(
        async (path: string) => {
            if (!useFireflyProfileStore.getState().currentProfileSession) {
                openLoginModalWithGuard();
                return;
            }

            if (!useFireflyWalletStore.getState().isAuthorized) {
                await waitForAuthorization();
            }

            openFireflyWallet({ path });
        },
        [openFireflyWallet],
    );

    return (
        <div className="flex shrink-0 items-center gap-2 md:gap-3">
            <div className="hidden items-center md:flex">
                <MetricButton
                    label={<Trans>Portfolio</Trans>}
                    value={portfolioText}
                    onClick={() => void openCardsWallet(CARDS_WALLET_PATH)}
                />
                <MetricButton
                    label={<Trans>Cash</Trans>}
                    value={cashText}
                    onClick={() => void openCardsWallet(CARDS_WALLET_PATH)}
                />
            </div>
            <button
                type="button"
                disabled={isConnecting}
                aria-busy={isConnecting}
                className="flex h-10 items-center justify-center gap-2 rounded-full bg-main px-5 text-sm font-bold text-primaryBottom transition-opacity hover:opacity-80 disabled:cursor-not-allowed disabled:opacity-60"
                onClick={() => {
                    if (showConnect) {
                        void connect();
                        return;
                    }
                    captureCardsEvent(EventId.CARDS_DEPOSIT_CLICK, {});
                    void openCardsWallet(CARDS_DEPOSIT_WALLET_PATH);
                }}
            >
                {isConnecting ? <LoadingIcon size={14} /> : null}
                {isConnecting ? (
                    <Trans>Connecting…</Trans>
                ) : showConnect ? (
                    <Trans>Connect</Trans>
                ) : (
                    <Trans>Deposit</Trans>
                )}
            </button>
        </div>
    );
});

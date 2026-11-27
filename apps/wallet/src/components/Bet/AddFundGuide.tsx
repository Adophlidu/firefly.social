import PolymarketEntryIcon from '@dimensiondev/assets/bet-entry.svg';
import { Trans } from '@lingui/react/macro';
import { useNavigate } from '@tanstack/react-router';

import { BetNavigationBar } from '#/components/Bet/BetNavigationBar.js';
import { FundingGate } from '#/components/Deposit/FundingGate.js';
import { ModalType } from '#/configs/modalRoutes.js';
import { captureWalletTelemetryEvent, WalletTelemetryEventId } from '#/helpers/swap/swapAnalytics.js';
import { useOpenBetDeposit } from '#/hooks/bet/useOpenBetDeposit.js';

export function AddFundGuide() {
    const navigate = useNavigate();
    const openBetDeposit = useOpenBetDeposit();

    const openDepositViaCrypto = () => {
        // Explicit QR entry, so telemetry fires (the balance-gated shortcut is silent).
        captureWalletTelemetryEvent(WalletTelemetryEventId.BETS_DEPOSIT_VIA_CRYPTO_CLICK, {});
        navigate({ to: '/bet', search: { modal: ModalType.DepositViaCrypto } });
    };

    return (
        // A fixed overlay: the guide stands in for the bet page while the account cannot trade.
        <FundingGate
            className="fixed inset-0 z-10 flex w-full flex-col bg-pageBg dark:bg-lightBg"
            navigation={<BetNavigationBar hideExportKey />}
            icon={<PolymarketEntryIcon width={88} height={88} />}
            title={<Trans>Predict on Polymarket</Trans>}
            description={<Trans>Add funds to your predict wallet to buy Yes or No on real-world events.</Trans>}
            primary={{ label: <Trans>Fund via Firefly Wallet</Trans>, onClick: () => openBetDeposit() }}
            secondary={{ label: <Trans>Deposit via Crypto Address</Trans>, onClick: openDepositViaCrypto }}
        />
    );
}

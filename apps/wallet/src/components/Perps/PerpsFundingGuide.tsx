import { Trans } from '@lingui/react/macro';
import { memo } from 'react';

import FundingGuideIcon from '#/assets/perps/funding-guide.svg';
import { FundingGate } from '#/components/Deposit/FundingGate.js';
import { NavigationBar } from '#/components/NavigationBar.js';

interface Props {
    onBack: () => void;
    onFund: () => void;
    /** Opens the crypto-address QR flow (/deposit?account=perps), parallel to the bet gate. */
    onDepositViaCrypto: () => void;
}

export const PerpsFundingGuide = memo(function PerpsFundingGuide({ onBack, onFund, onDepositViaCrypto }: Props) {
    return (
        <FundingGate
            navigation={
                <NavigationBar onBack={onBack}>
                    <Trans>Perpetuals</Trans>
                </NavigationBar>
            }
            icon={<FundingGuideIcon width={81} height={81} />}
            title={<Trans>Perpetuals on Hyperliquid</Trans>}
            description={<Trans>Add USDC to your perps wallet to go long or short on BTC, ETH and more.</Trans>}
            primary={{ label: <Trans>Fund via Firefly Wallet</Trans>, onClick: onFund }}
            secondary={{ label: <Trans>Deposit via Crypto Address</Trans>, onClick: onDepositViaCrypto }}
        />
    );
});

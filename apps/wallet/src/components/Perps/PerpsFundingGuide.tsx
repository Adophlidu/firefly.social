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
            description={
                <Trans>
                    Add USDC to your perps wallet to go long or short on crypto like BTC and ETH, and on stocks, indices
                    and commodities such as NVDA, the S&P 500 and gold. These are perpetual contracts that follow the
                    price; you do not own the underlying asset.
                </Trans>
            }
            primary={{ label: <Trans>Deposit Now</Trans>, onClick: onFund }}
            secondary={{ label: <Trans>Deposit via Crypto Address</Trans>, onClick: onDepositViaCrypto }}
        />
    );
});

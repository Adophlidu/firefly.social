import { Trans } from '@lingui/react/macro';
import { memo } from 'react';

import FundingGuideIcon from '#/assets/perps/funding-guide.svg';
import { Button } from '#/components/Button.js';
import { NavigationBar } from '#/components/NavigationBar.js';

interface Props {
    onBack: () => void;
    onFund: () => void;
}

export const PerpsFundingGuide = memo(function PerpsFundingGuide({ onBack, onFund }: Props) {
    return (
        <div className="flex min-h-0 w-full flex-1 flex-col bg-primaryBottom text-main">
            <NavigationBar onBack={onBack}>
                <Trans>Perpetuals</Trans>
            </NavigationBar>
            <main className="flex min-h-0 flex-1 items-center justify-center pb-11 text-center">
                <div className="flex w-[calc(100%-2rem)] max-w-[351px] flex-col items-center gap-6 rounded-[15px] p-6">
                    <div className="flex size-[88px] items-center justify-center">
                        <FundingGuideIcon width={81} height={81} />
                    </div>
                    <div className="flex w-full flex-col items-center gap-2">
                        <h1 className="text-lg font-semibold leading-none">
                            <Trans>Perpetuals on Hyperliquid</Trans>
                        </h1>
                        <p className="max-w-[260px] text-sm font-medium leading-[18px] text-second">
                            <Trans>Add USDC to your perps wallet to go long or short on BTC, ETH and more.</Trans>
                        </p>
                    </div>
                    <Button
                        type="button"
                        variant="primary"
                        rounded
                        className="h-12 w-full text-base font-bold leading-6"
                        onClick={onFund}
                    >
                        <Trans>Fund via Firefly Wallet</Trans>
                    </Button>
                </div>
            </main>
        </div>
    );
});

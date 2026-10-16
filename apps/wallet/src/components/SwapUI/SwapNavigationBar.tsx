import { SettingsIcon } from '@dimensiondev/icons/SettingsIcon';
import { Trans } from '@lingui/react/macro';
import { useAtomValue, useSetAtom } from 'jotai';

import { Button } from '#/components/Button.js';
import { NavigationBar, NavigationBarRight } from '#/components/NavigationBar.js';
import { SwapSettings } from '#/components/SwapUI/SwapSettings.js';
import { useComeback } from '#/components/useComeback.js';
import { isCrossChainAtom, resetSwapWalletContext } from '#/store/swap/swapState.js';

export function SwapNavigationBar() {
    const isCrossChain = useAtomValue(isCrossChainAtom);
    const resetContext = useSetAtom(resetSwapWalletContext);
    const comeback = useComeback();

    const handleBack = () => {
        resetContext();
        comeback();
    };

    return (
        <NavigationBar onBack={handleBack}>
            {isCrossChain ? <Trans>Bridge</Trans> : <Trans>Swap</Trans>}
            <NavigationBarRight>
                <SwapSettings
                    trigger={
                        <Button variant="ghost" size="icon" className="[&_svg]:size-6">
                            <SettingsIcon width={24} height={24} />
                        </Button>
                    }
                />
            </NavigationBarRight>
        </NavigationBar>
    );
}

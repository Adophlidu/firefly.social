import { NetworkType } from '@dimensiondev/enums';
import { Tab, Tabs } from '@dimensiondev/ui/Tabs';
import { unreachable } from '@dimensiondev/utils/unreachable';
import { memo, useCallback, useContext } from 'react';

import { useWalletAccountAll } from '#/hooks/useAccountByNetwork.js';
import { RedPacketContext, redPacketTypeTabs } from '#/modals/RedPacketModal/RedPacketContext.js';

interface TypeTabsProps {
    onChange?: (newType: NetworkType) => void;
}

export const TypeTabs = memo<TypeTabsProps>(function TypeTabs({ onChange }) {
    const { networkType, setNetworkType, setToken, setRawAmount } = useContext(RedPacketContext);
    const { ethereum, solana } = useWalletAccountAll();

    const onTypeChange = useCallback(
        (newType: NetworkType) => {
            switch (newType) {
                case NetworkType.Solana:
                    if (!solana.address) {
                        solana.connect();
                        return;
                    }
                    break;
                case NetworkType.Ethereum:
                    if (!ethereum.address) {
                        ethereum.connect();
                        return;
                    }
                    break;
                default:
                    unreachable(newType);
            }

            setToken(undefined);
            setRawAmount('');
            setNetworkType(newType);
            onChange?.(newType);
        },
        [ethereum, solana, setNetworkType, setToken, setRawAmount, onChange],
    );

    return (
        <Tabs value={networkType} onChange={onTypeChange} variant="solid" className="self-start">
            {redPacketTypeTabs.map((tab) => (
                <Tab value={tab.value} key={tab.value}>
                    {tab.label}
                </Tab>
            ))}
        </Tabs>
    );
});

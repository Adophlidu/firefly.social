import { NetworkType } from '@dimensiondev/enums';
import { Loading } from '@dimensiondev/ui/Loading';
import { Tab, Tabs } from '@dimensiondev/ui/Tabs';
import { Trans } from '@lingui/react/macro';
import { memo, Suspense, useContext, useState } from 'react';

import { useChainContext } from '#/hooks/useChainContext.js';
import { EvmHistoryList } from '#/modals/RedPacketModal/EvmHistoryList.js';
import { RedPacketContext } from '#/modals/RedPacketModal/RedPacketContext.js';
import { SolanaHistoryList } from '#/modals/RedPacketModal/SolanaHistoryList.js';
import { TypeTabs } from '#/modals/RedPacketModal/TypeTabs.js';
import { ActionType } from '#/providers/types/FireflyRedPacket.js';

export default memo(function HistoryView() {
    const { networkType } = useContext(RedPacketContext);
    const [historyType, setHistoryType] = useState<ActionType>(ActionType.Claim);
    const { account } = useChainContext({ networkType });

    return (
        <div className="flex flex-1 grow flex-col bg-lightBottom px-4 py-2 dark:bg-darkBottom">
            <div className="flex gap-2">
                <Tabs value={historyType} onChange={setHistoryType} variant="solid" className="self-start">
                    <Tab value={ActionType.Claim} key="claimed">
                        <Trans>Claimed</Trans>
                    </Tab>
                    <Tab value={ActionType.Send} key="sent">
                        <Trans>Created</Trans>
                    </Tab>
                </Tabs>
                <TypeTabs />
            </div>

            <div className="no-scrollbar box-border flex grow flex-col gap-1 overflow-auto p-3">
                <Suspense fallback={<Loading className="!min-h-52" />}>
                    {networkType === NetworkType.Solana ? (
                        <SolanaHistoryList address={account} historyType={historyType} />
                    ) : (
                        <EvmHistoryList address={account} historyType={historyType} />
                    )}
                </Suspense>
            </div>
        </div>
    );
});

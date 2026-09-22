import { STATUS } from '@dimensiondev/enums';
import { envs } from '@dimensiondev/envs/wallet';
import { TabBar, TabBarItem, TabBarList } from '@dimensiondev/ui/TabBar';
import { classNames } from '@dimensiondev/utils/classNames';
import { Trans } from '@lingui/react/macro';
import { Link, useLocation, useNavigate } from '@tanstack/react-router';
import { useSetAtom } from 'jotai';
import { compact } from 'lodash-es';
import { type PropsWithChildren, useCallback, useState } from 'react';

import { BetEntry } from '#/components/Bet/BetEntry.js';
import { DepositModal } from '#/components/DepositModal/index.js';
import { FireflyWalletHomePageUI } from '#/components/FireflyWallet/FireflyWalletHomePageUI.js';
import { PerpsEntry } from '#/components/Perps/PerpsEntry.js';
import { SECOND_TAB_ITEM_CLASS_NAME, SECOND_TAB_LIST_CLASS_NAME } from '#/components/tabBarClassNames.js';
import { ModalType } from '#/configs/modalRoutes.js';
import { captureWalletTelemetryEvent, WalletTelemetryEventId } from '#/helpers/swap/swapAnalytics.js';
import { useTotalBalance } from '#/hooks/useTotalBalance.js';
import { resetSwapWalletContext } from '#/store/swap/swapState.js';

export function FireflyWalletHomePage({ children }: PropsWithChildren) {
    const { data: balance = '0', isFetching: isLoadingBalance } = useTotalBalance();
    const [isDepositModalOpen, setIsDepositModalOpen] = useState(false);

    const navigate = useNavigate();
    const resetSwapCtx = useSetAtom(resetSwapWalletContext);
    const location = useLocation();
    const currentPathname = location.pathname;

    const openReceiveModal = useCallback(() => {
        captureWalletTelemetryEvent(WalletTelemetryEventId.WALLET_RECEIVE_CLICK, {});
        navigate({
            to: location.pathname,
            search: { modal: ModalType.Receive },
            replace: true,
        });
    }, [location.pathname, navigate]);

    const onDepositModalClose = useCallback(() => {
        setIsDepositModalOpen(false);
    }, []);
    const openDepositModal = useCallback(() => {
        setIsDepositModalOpen(true);
    }, []);

    const openSwap = useCallback(() => {
        captureWalletTelemetryEvent(WalletTelemetryEventId.WALLET_SWAP_CLICK, {});
        resetSwapCtx();
        navigate({ to: '/swap' });
    }, [navigate, resetSwapCtx]);

    return (
        <>
            <FireflyWalletHomePageUI
                balance={balance}
                loadingBalance={isLoadingBalance}
                className="w-full max-w-[800px]"
                onReceive={openReceiveModal}
                onSend={() => {
                    captureWalletTelemetryEvent(WalletTelemetryEventId.WALLET_SEND_CLICK, {});
                    navigate({ to: '/send/tokens' });
                }}
                onSwap={openSwap}
                onFund={openDepositModal}
            >
                <BetEntry className="mt-3" />
                {envs.external.NEXT_PUBLIC_PERPS_FEATURES === STATUS.Enabled ? <PerpsEntry className="mt-3" /> : null}
            </FireflyWalletHomePageUI>
            <TabBar
                value={currentPathname}
                onValueChange={(value) => {
                    if (value === '/transactions') {
                        captureWalletTelemetryEvent(WalletTelemetryEventId.WALLET_TRANSACTIONS_TAB_CLICK, {});
                    } else if (value === '/') {
                        captureWalletTelemetryEvent(WalletTelemetryEventId.WALLET_TOKENS_TAB_CLICK, {});
                    }
                    navigate({ to: value, resetScroll: false });
                }}
                className="sticky top-0 z-10 mb-2 mt-4 w-full max-w-[800px] bg-primaryBottom px-4"
            >
                <TabBarList className={classNames(SECOND_TAB_LIST_CLASS_NAME, 'w-full')}>
                    {compact([
                        { pathname: '/', label: <Trans>Tokens</Trans> },
                        { pathname: '/transactions', label: <Trans>Transactions</Trans> },
                    ]).map(({ pathname, label }) => {
                        return (
                            <TabBarItem
                                as={Link}
                                to={pathname}
                                value={pathname}
                                key={pathname}
                                className={SECOND_TAB_ITEM_CLASS_NAME}
                                onClick={(e: React.MouseEvent<HTMLAnchorElement>) => e.preventDefault()}
                            >
                                {label}
                            </TabBarItem>
                        );
                    })}
                </TabBarList>
            </TabBar>
            <DepositModal open={isDepositModalOpen} onClose={onDepositModalClose} />
            {children}
        </>
    );
}

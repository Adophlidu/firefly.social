import { createFileRoute, Outlet } from '@tanstack/react-router';
import { z } from 'zod/v3';

import { FireflyWalletHomePage } from '#/components/FireflyWallet/FireflyWalletHomePage.js';
import { WALLET_HOME_TABS } from '#/components/FireflyWallet/walletHomeTab.js';
import { ModalType } from '#/configs/modalRoutes.js';

const homeSearchSchema = z
    .object({
        modal: z.nativeEnum(ModalType).optional(),
        tab: z.enum(WALLET_HOME_TABS).optional(),
    })
    .passthrough();

export const Route = createFileRoute('/_home')({
    component: RootLayout,
    validateSearch: homeSearchSchema,
});

function RootLayout() {
    // ui-v2: scopes the token variables the portfolio hero (PnL row, chart) uses.
    return (
        <div className="ui-v2 flex w-full flex-1 flex-col items-center bg-ui-v2-surface-background">
            <FireflyWalletHomePage>
                <Outlet />
            </FireflyWalletHomePage>
        </div>
    );
}

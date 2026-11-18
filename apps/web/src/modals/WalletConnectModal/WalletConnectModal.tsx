'use client';

import { ClickOrigin } from '@dimensiondev/enums';
import { Modal } from '@dimensiondev/ui/Modal';
import { delay } from '@dimensiondev/utils/delay';
import { useAppKitTheme } from '@reown/appkit/react';
import { RouterProvider } from '@tanstack/react-router';
import type { Ref } from 'react';

import { useIsDarkMode } from '#/hooks/useIsDarkMode.js';
import { useSingletonModal } from '#/hooks/useSingletonModal.js';
import { WalletConnectContext } from '#/hooks/useWalletConnectContext.js';
import type { WalletConnectModalRefType } from '#/modals/WalletConnectModal/refs.js';
import { walletRouter } from '#/modals/WalletConnectModal/routes.js';

interface Props {
    ref: Ref<WalletConnectModalRefType>;
}

function WalletConnectModalRoot({ ref }: Props) {
    const isDark = useIsDarkMode();
    const { setThemeMode } = useAppKitTheme();
    const { setNetworkType, unsetNetworkType, setOrigin, setCustomTitle } = WalletConnectContext.useContainer();

    const [open, dispatch] = useSingletonModal(ref, {
        name: 'wallet-connect-modal',
        onOpen: (props) => {
            setThemeMode(isDark ? 'dark' : 'light');
            setNetworkType(props?.networkType ? props.networkType : undefined);
            setOrigin(props?.origin ?? ClickOrigin.Others);
            setCustomTitle(props?.customTitle || null);
        },
        onClose: async () => {
            await delay(300);

            unsetNetworkType();
            // The page is unlocked by now; the router's default scroll reset would jump it to the top.
            walletRouter.navigate({ to: '/main', replace: true, resetScroll: false });
        },
    });

    return (
        <Modal open={open} onClose={() => dispatch?.close()}>
            <div className="max-md:h-screen max-md:w-screen">
                <RouterProvider router={walletRouter} />
            </div>
        </Modal>
    );
}

export function WalletConnectModal({ ref, ...props }: Props) {
    return (
        <WalletConnectContext.Provider>
            <WalletConnectModalRoot {...props} ref={ref} />
        </WalletConnectContext.Provider>
    );
}

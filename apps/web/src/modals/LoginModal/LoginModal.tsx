import { type FarcasterSignType, LensSignType, Source } from '@dimensiondev/enums';
import { useIsMedium } from '@dimensiondev/hooks/useMediaQuery';
import { Modal } from '@dimensiondev/ui/Modal';
import { resolveSourceInUrl } from '@dimensiondev/web3/resolvers/sourceInUrl';
import { createMemoryHistory, createRouter, RouterProvider } from '@tanstack/react-router';
import { type Ref, useRef, useState } from 'react';
import urlcat from 'urlcat';

import { IS_MOBILE_DEVICE } from '#/constants/browser.js';
import { useIsLoginFirefly } from '#/hooks/useIsLoginFirefly.js';
import { useSingletonModal } from '#/hooks/useSingletonModal.js';
import { MainView } from '#/modals/LoginModal/MainView.js';
import type { LoginModalOpenProps, LoginModalRefType } from '#/modals/LoginModal/refs.js';
import { routeTree } from '#/modals/LoginModal/routes.js';
import {
    captureFarcasterLoginAbandon,
    takeFarcasterLoginCompleted,
} from '#/providers/telemetry/captureFarcasterEvent.js';

interface LoginRouterOptions {
    initialEntries?: string[];
    initialIndex?: number;
}

const defaultLoginRouterOptions = {
    initialEntries: ['/main'],
    initialIndex: 0,
} satisfies LoginRouterOptions;

function createLoginRouter(options: LoginRouterOptions = defaultLoginRouterOptions) {
    const { initialEntries = defaultLoginRouterOptions.initialEntries, initialIndex = 0 } = options;
    const memoryHistory = createMemoryHistory({
        initialEntries,
        initialIndex,
    });

    const router = createRouter({
        routeTree,
        history: memoryHistory,
        defaultPendingMinMs: 0,
        defaultPendingComponent: MainView,
    });

    return router;
}

interface Props {
    ref: Ref<LoginModalRefType>;
}

export function LoginModal({ ref }: Props) {
    const isMedium = useIsMedium();
    const routerRef = useRef(createLoginRouter());
    const [props, setProps] = useState<LoginModalOpenProps | null>(null);

    const isLogin = useIsLoginFirefly();

    const [open, dispatch] = useSingletonModal(ref, {
        name: 'login-modal',
        onOpen: (props) => {
            setProps(props || null);
            if (props?.source) {
                const initialEntries = [
                    '/main',
                    props.source === Source.Lens && props.options?.expectedLensSignType === LensSignType.OrbScan
                        ? '/orb'
                        : urlcat(`/${resolveSourceInUrl(props.source)}`, props.options ?? {}),
                ];
                routerRef.current = createLoginRouter({
                    initialEntries,
                    initialIndex: 1,
                });
            } else {
                routerRef.current = createLoginRouter();
                routerRef.current.history.replace(urlcat('/main', { isLogin }));
            }
        },
        onClose: () => {
            // The reauthorize funnel counts a Farcaster-view close without a login as an abandon.
            const location = routerRef.current.state.location;
            if (location.pathname === '/farcaster' && !takeFarcasterLoginCompleted()) {
                const signType = (location.search as { signType?: FarcasterSignType | null }).signType ?? null;
                captureFarcasterLoginAbandon(signType, IS_MOBILE_DEVICE);
            }
            setProps(null);
        },
    });

    const Router = <RouterProvider router={routerRef.current} context={{ props }} />;

    return (
        <Modal open={open} onClose={() => dispatch?.close()} enableBackdrop={isMedium} disableDialogClose={false}>
            <div className="max-md:h-screen max-md:w-screen">{Router}</div>
        </Modal>
    );
}

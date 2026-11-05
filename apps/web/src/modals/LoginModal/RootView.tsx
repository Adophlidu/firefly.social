import { CloseButton } from '@dimensiondev/ui/CloseButton';
import { ModalTitle } from '@dimensiondev/ui/ModalTitle';
import { Trans } from '@lingui/react/macro';
import { Outlet, rootRouteId, useMatch, useRouter, useRouterState } from '@tanstack/react-router';

import { closeLoginModal } from '#/controllers/openLoginModal.js';
import type { LoginModalOpenProps } from '#/modals/LoginModal/refs.js';

export function RootView() {
    const router = useRouter();
    const { matches, location } = useRouterState();
    const { context } = useMatch({ from: rootRouteId }) as {
        context: { props?: LoginModalOpenProps };
    };

    const isMain = location.pathname === '/main';
    const noBackButton = context?.props?.options?.noBackButton;
    const showBackButton = !isMain && !noBackButton;

    const contextTitle = [...matches].reverse().find((x) => x.context.title)?.context.title;
    const title = contextTitle ?? <Trans>Login to Firefly</Trans>;

    return (
        <div className="flex transform-gpu flex-col rounded-xl bg-bgModal transition-all max-md:h-full max-md:rounded-none">
            <ModalTitle
                title={title}
                enableClose={!showBackButton}
                enableBack={showBackButton}
                onClose={closeLoginModal}
                // history.back() is buggy, use .replace() instead.
                onBack={() => router.history.replace('/main')}
                // Sub-views keep a close button so a reauthorize flow can be left in one tap.
                actions={showBackButton ? <CloseButton onClick={closeLoginModal} /> : null}
            />
            <Outlet />
        </div>
    );
}

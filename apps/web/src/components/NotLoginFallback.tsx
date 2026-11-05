'use client';

import { type LoginFallbackSource, Source } from '@dimensiondev/enums';
import { NotLoginFallback as UINotLoginFallback } from '@dimensiondev/ui/NotLoginFallback';
import { type HTMLProps, memo, type ReactNode } from 'react';

import { openLoginModalWithGuard } from '#/controllers/openLoginModal.js';
import { openWalletConnectModal } from '#/controllers/openWalletConnectModal.js';
import { resolveSourceName } from '#/helpers/resolveSourceName.js';
import { useAsyncStatus } from '#/hooks/useAsyncStatus.js';

interface NotLoginFallbackProps extends HTMLProps<HTMLDivElement> {
    source: LoginFallbackSource;
    message?: ReactNode;
    actionLabel?: ReactNode;
}

export const NotLoginFallback = memo<NotLoginFallbackProps>(function NotLoginFallback({ source, ...rest }) {
    const connecting = useAsyncStatus(Source.Twitter) && source === Source.Twitter;

    return (
        <UINotLoginFallback
            {...rest}
            source={source}
            sourceName={resolveSourceName(source)}
            connecting={connecting}
            onAction={() => {
                if (source === Source.Wallet) {
                    openWalletConnectModal();
                    return;
                }
                openLoginModalWithGuard();
            }}
        />
    );
});

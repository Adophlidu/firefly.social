'use client';

import { type LoginFallbackSource, PageRoute, Source } from '@dimensiondev/enums';
import { NotLoginFallback as UINotLoginFallback } from '@dimensiondev/ui/NotLoginFallback';
import { bom } from '@dimensiondev/utils/bom';
import { type HTMLProps, memo, type ReactNode } from 'react';

import { openWalletConnectModal } from '#/controllers/openWalletConnectModal.js';
import { resolveSourceName } from '#/helpers/resolveSourceName.js';
import { useAsyncStatus } from '#/hooks/useAsyncStatus.js';

interface NotLoginFallbackProps extends HTMLProps<HTMLDivElement> {
    source: LoginFallbackSource;
    message?: ReactNode;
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
                if (bom.location) bom.location.href = PageRoute.Signup;
            }}
        />
    );
});

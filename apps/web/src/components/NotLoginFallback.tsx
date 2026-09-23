'use client';

import { type LoginFallbackSource, Source } from '@dimensiondev/enums';
import { NotLoginFallback as UINotLoginFallback } from '@dimensiondev/ui/NotLoginFallback';
import { bom } from '@dimensiondev/utils/bom';
import { stripLocalePathname } from '@dimensiondev/utils/stripLocalePathname';
import { type HTMLProps, memo, type ReactNode } from 'react';

import { openWalletConnectModal } from '#/controllers/openWalletConnectModal.js';
import { resolveSourceName } from '#/helpers/resolveSourceName.js';
import { buildSignupPath } from '#/helpers/signupNextPath.js';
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
                // Same `?next=` the proxy uses, so signing up returns the visitor to this page.
                if (bom.location) {
                    bom.location.href = buildSignupPath(
                        `${stripLocalePathname(bom.location.pathname)}${bom.location.search}`,
                    );
                }
            }}
        />
    );
});

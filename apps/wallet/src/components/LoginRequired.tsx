import { envs } from '@dimensiondev/envs/wallet';
import { Trans } from '@lingui/react/macro';
import type { PropsWithChildren } from 'react';

import { Button } from '#/components/ui/button.js';
import { useIsLoginFirefly } from '#/hooks/useIsLogin.js';

export function LoginRequired({ children }: PropsWithChildren) {
    const isLogin = useIsLoginFirefly();
    if (!isLogin) {
        return (
            <div className="flex h-48 w-full flex-col items-center justify-center">
                <Button asChild>
                    <a href={envs.external.NEXT_PUBLIC_SITE_URL} target="_blank" rel="noopener noreferrer">
                        <Trans>Login In Firefly</Trans>
                    </a>
                </Button>
            </div>
        );
    }
    return children;
}

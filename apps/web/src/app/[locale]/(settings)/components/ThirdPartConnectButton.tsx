'use client';

import type { ThirdPartySource } from '@dimensiondev/enums';
import { Source } from '@dimensiondev/enums';
import { useAsyncFn } from '@dimensiondev/hooks/useAsyncFn';
import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { safeUnreachable } from '@dimensiondev/utils/unreachable';
import { resolveSourceInUrl } from '@dimensiondev/web3/resolvers/sourceInUrl';
import { Trans } from '@lingui/react/macro';
import { signIn } from 'next-auth/react';

import { openAndWaitForCloseLoginModal } from '#/controllers/openLoginModal.js';
import { enqueueMessageFromError } from '#/helpers/enqueueMessage.js';
import { getTelegramLoginUrl } from '#/providers/firefly/auth/getTelegramLoginUrl.js';

interface Props {
    source: ThirdPartySource | Source.Email;
}

export function ThirdPartConnectButton({ source }: Props) {
    const [{ loading }, handleConnect] = useAsyncFn(async (source: ThirdPartySource | Source.Email) => {
        try {
            switch (source) {
                case Source.Telegram:
                    const url = await getTelegramLoginUrl();
                    if (!url) return;
                    location.href = url;
                    break;
                case Source.Apple:
                case Source.Google:
                    await signIn(resolveSourceInUrl(source));
                    break;
                case Source.Email:
                    await openAndWaitForCloseLoginModal({
                        source: Source.Email,
                    });
                    break;
                default:
                    safeUnreachable(source);
            }
        } catch (error) {
            enqueueMessageFromError(error, <Trans>Failed to connect on {source}</Trans>);
            throw error;
        }
    }, []);

    if (loading) {
        return <LoadingIcon className="text-lightMain" />;
    }

    return (
        <ClickableButton
            className="text-medium font-bold leading-4 text-lightMain"
            disabled={loading}
            onClick={() => handleConnect(source)}
        >
            <Trans>Connect</Trans>
        </ClickableButton>
    );
}

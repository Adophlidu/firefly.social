'use client';

import type { ThirdPartySource } from '@dimensiondev/enums';
import { useAsyncFn } from '@dimensiondev/hooks/useAsyncFn';
import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { Trans } from '@lingui/react/macro';

import { enqueueMessageFromError } from '#/helpers/enqueueMessage.js';
import { startThirdPartyAuth } from '#/services/startThirdPartyAuth.js';

interface Props {
    source: ThirdPartySource;
}

export function ThirdPartConnectButton({ source }: Props) {
    const [{ loading }, handleConnect] = useAsyncFn(async (source: ThirdPartySource) => {
        try {
            await startThirdPartyAuth(source);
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
            touchTarget
            disabled={loading}
            onClick={() => handleConnect(source)}
        >
            <Trans>Connect</Trans>
        </ClickableButton>
    );
}

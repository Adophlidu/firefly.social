import SwitchIcon from '@dimensiondev/assets/swap2.svg';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { Trans } from '@lingui/react/macro';
import { useMutation } from '@tanstack/react-query';
import { useAtomValue } from 'jotai';
import { memo } from 'react';

import { Button } from '#/components/Button.js';
import { enqueueErrorMessage } from '#/helpers/enqueueMessage.js';
import { resolveCoinbaseBuyerUrl } from '#/helpers/resolveCoinbaseBuyerUrl.js';
import { logger } from '#/lib/Logger.js';
import { privyAuthApi } from '#/providers/privy/auth.js';
import { evmWalletAddressAtom } from '#/store/embeddedWallets.js';

const NETWORK = 'ethereum';
const ASSET = 'ETH';

export const ExchangeEntrance = memo(function ExchangeEntrance() {
    const evmAddress = useAtomValue(evmWalletAddressAtom);

    const { mutateAsync, isPending } = useMutation({
        mutationKey: ['buyer-token', evmAddress?.toLowerCase()],
        mutationFn: async () => {
            try {
                if (!evmAddress) return;

                const result = await privyAuthApi.getCoinbaseBuyerToken(evmAddress, NETWORK, ASSET);
                const url = resolveCoinbaseBuyerUrl(result, NETWORK, ASSET);
                window.open(url, '_blank', 'noopener,noreferrer');
            } catch (error) {
                logger.error('Failed to fetch exchange options', error);
                enqueueErrorMessage(
                    error instanceof Error ? (
                        error.message
                    ) : (
                        <Trans>Failed to init exchange options. Please try again later.</Trans>
                    ),
                );
            }
        },
    });

    return (
        <Button
            variant="outline"
            className="flex h-14 w-full items-center justify-start gap-3 text-main hover:bg-lightBg"
            disabled={isPending}
            onClick={() => mutateAsync()}
        >
            {isPending ? <LoadingIcon size={24} /> : <SwitchIcon className="size-6 text-main" width={24} height={24} />}
            <span className="text-base text-main">
                <Trans>Transfer from an exchange</Trans>
            </span>
        </Button>
    );
});

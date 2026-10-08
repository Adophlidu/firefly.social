import { envs } from '@dimensiondev/envs/wallet';
import { Trans } from '@lingui/react/macro';
import { useMutation } from '@tanstack/react-query';
import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { useAtomValue } from 'jotai';
import urlcat from 'urlcat';

import { DepositMethodList } from '#/components/Deposit/DepositMethodList.js';
import { NavigationBar } from '#/components/NavigationBar.js';
import { resolveTokensCryptoTarget } from '#/helpers/deposit/depositEntry.js';
import { enqueueErrorMessage } from '#/helpers/enqueueMessage.js';
import { resolveCoinbaseBuyerUrl } from '#/helpers/resolveCoinbaseBuyerUrl.js';
import { logger } from '#/lib/Logger.js';
import { privyAuthApi } from '#/providers/privy/auth.js';
import { depositSelectionAtom } from '#/store/deposit/depositSelection.js';
import { evmWalletAddressAtom } from '#/store/embeddedWallets.js';

export const Route = createFileRoute('/deposit/method')({
    component: DepositMethodPage,
});

function DepositMethodPage() {
    const navigate = useNavigate();
    const evmAddress = useAtomValue(evmWalletAddressAtom);
    // A repeat crypto deposit skips Select Network and reopens its QR directly.
    const rememberedNetwork = useAtomValue(depositSelectionAtom('tokens'));
    const onSelectCrypto = () => {
        const target = resolveTokensCryptoTarget(rememberedNetwork);
        navigate(
            target.to === '/deposit/qr'
                ? { to: '/deposit/qr', search: { account: 'tokens', chain: target.chainId } }
                : { to: '/deposit/network', search: { account: 'tokens' } },
        );
    };

    // Both Coinbase rows land on the same one-click buyer flow: the exchange
    // transfer and the card/bank on-ramp are experiences of the same widget.
    const { mutateAsync, isPending } = useMutation({
        mutationKey: ['buyer-token', evmAddress?.toLowerCase()],
        mutationFn: async () => {
            try {
                if (!evmAddress) return;
                const result = await privyAuthApi.getCoinbaseBuyerToken(evmAddress, 'ethereum', 'ETH');
                const url = resolveCoinbaseBuyerUrl(result, 'ethereum', 'ETH');
                window.open(url, '_blank', 'noopener');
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
        <>
            <NavigationBar>
                <Trans>Select Method</Trans>
            </NavigationBar>
            <div className="flex w-full flex-1 flex-col gap-4 px-4 pb-2 pt-3">
                <DepositMethodList
                    onSelectCrypto={onSelectCrypto}
                    onSelectCoinbase={() => mutateAsync()}
                    onSelectFiat={() =>
                        // The fiat on-ramp lives on the main site (/onramp), not in the wallet iframe.
                        window.open(urlcat(envs.external.NEXT_PUBLIC_SITE_URL, '/onramp'), '_blank', 'noopener')
                    }
                    isCoinbasePending={isPending}
                />
            </div>
        </>
    );
}

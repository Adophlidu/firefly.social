'use client';

import { decodePerpsMutationSettled } from '@dimensiondev/iframe-bridge';
import { t } from '@lingui/core/macro';
import { useEffect } from 'react';

import { toPerpsCoinDisplayName } from '#/components/Perps/marketSelection.js';
import { resolvePerpsOrderShare } from '#/components/Perps/perpsOrderShare.js';
import { openComposeModal } from '#/controllers/openComposeModal.js';
import { enqueueLinkSuccessMessage } from '#/helpers/enqueueLinkMessage.js';
import { toPerpsShareLink } from '#/helpers/perpsShareImage.js';
import { useGlobalState } from '#/store/useGlobalStore.js';

/**
 * After an order opens a position, offers to post about it: a toast whose action opens the
 * composer with a line about the trade and a link that opens the same order form for readers.
 * The position has no PnL yet at this point, so there is no card, only the link.
 */
export function usePerpsOrderSharePrompt(address?: string) {
    const subscribeToWalletEvents = useGlobalState.use.subscribeToWalletEvents();

    useEffect(() => {
        if (!address) return;
        return subscribeToWalletEvents('PERPS_MUTATION_SETTLED', (data) => {
            const decoded = decodePerpsMutationSettled(data);
            if (!decoded.ok) return;
            if (decoded.value.address && decoded.value.address.toLowerCase() !== address.toLowerCase()) return;
            const share = resolvePerpsOrderShare(decoded.value);
            if (!share) return;

            const coinName = toPerpsCoinDisplayName(share.coin);
            const link = toPerpsShareLink(share.coin, share.side);
            enqueueLinkSuccessMessage(
                share.side === 'long'
                    ? t`You are long ${coinName}. Share this trade?`
                    : t`You are short ${coinName}. Share this trade?`,
                {
                    href: link,
                    actionLabel: t`Share`,
                    onOpen: () =>
                        openComposeModal({
                            type: 'compose',
                            chars: [
                                share.side === 'long'
                                    ? t`Just went long $${coinName} on Firefly.`
                                    : t`Just went short $${coinName} on Firefly.`,
                                ' \n\n',
                                link,
                            ],
                        }),
                },
            );
        });
    }, [address, subscribeToWalletEvents]);
}

'use client';

import { isEmbedded } from '@dimensiondev/campaign/bridge/isEmbedded';
import { delay } from '@dimensiondev/utils/delay';
import { useTranslations } from 'next-intl';
import { useCallback } from 'react';
import { toast } from 'sonner';

import { openPolymarketEventDetail } from '#/helpers/openPolymarketEvent.js';
import { capturePolymarketEventOpenSuccess } from '#/providers/telemetry/captureCs2Event.js';

/** Opens a match's Polymarket event and reports the open as from the exclusive event. */
export function useOpenMatch() {
    const t = useTranslations('cs2.bracket');
    return useCallback(
        async (slug: string) => {
            try {
                if (isEmbedded()) {
                    // The host navigation tears this iframe down, so report first and let the GA hit flush.
                    await capturePolymarketEventOpenSuccess(slug);
                    await delay(300);
                    await openPolymarketEventDetail(slug);
                    return;
                }
                // Open before reporting: waiting on the account id would cost window.open its user activation.
                await openPolymarketEventDetail(slug);
                void capturePolymarketEventOpenSuccess(slug);
            } catch {
                toast.error(t('openError'));
            }
        },
        [t],
    );
}

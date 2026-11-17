'use client';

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
                await openPolymarketEventDetail(slug);
                void capturePolymarketEventOpenSuccess(slug);
            } catch {
                toast.error(t('openError'));
            }
        },
        [t],
    );
}

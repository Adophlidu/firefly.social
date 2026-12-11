'use client';

import { SITE_URL } from '@dimensiondev/envs/web';
import { t } from '@lingui/core/macro';
import { useEffect } from 'react';

import {
    isPerpsSharePromptActive,
    notePerpsSharePrompt,
    PERPS_SHARE_PROMPT_ACTIVE_MS,
    rememberPerpsRecapNudge,
    shouldNudgePerpsRecap,
} from '#/components/Perps/perpsRecapNudge.js';
import { openPerpsWeeklyRecapModal } from '#/controllers/openPerpsWeeklyRecapModal.js';
import { enqueueLinkInfoMessage } from '#/helpers/enqueueLinkMessage.js';
import type { PerpsWeeklyRecap } from '#/helpers/perps/buildPerpsWeeklyRecap.js';

/** Lets the page settle (and a share prompt from the same moment register) before nudging. */
const NUDGE_DELAY_MS = 2_000;

/** The toast that offers the weekly recap; View opens the recap modal. */
export function promptPerpsWeeklyRecap(address: string, recap?: PerpsWeeklyRecap) {
    notePerpsSharePrompt();
    enqueueLinkInfoMessage(t`Your week in Perps is ready`, {
        href: `${SITE_URL}/perpetuals`,
        actionLabel: t`View`,
        onOpen: () => openPerpsWeeklyRecapModal({ address, recap }),
    });
}

/**
 * Offers the weekly recap once per ISO week per address, when `hasClosedTrades` says the user
 * closed a trade in the last 7 days. It fetches nothing itself: the caller derives that from the
 * fills it already loaded, so a signed-out user or one without a perps account costs nothing.
 * Waits while another perps share prompt is on screen.
 */
export function usePerpsWeeklyRecapNudge(address: string | undefined, hasClosedTrades: boolean) {
    useEffect(() => {
        if (!address || !hasClosedTrades || !shouldNudgePerpsRecap(address, Date.now())) return;

        let timer: ReturnType<typeof setTimeout>;
        const attempt = () => {
            if (isPerpsSharePromptActive()) {
                timer = setTimeout(attempt, PERPS_SHARE_PROMPT_ACTIVE_MS);
                return;
            }
            // Another tab may have nudged in the meantime.
            if (!shouldNudgePerpsRecap(address, Date.now())) return;
            rememberPerpsRecapNudge(address, Date.now());
            promptPerpsWeeklyRecap(address);
        };
        timer = setTimeout(attempt, NUDGE_DELAY_MS);
        return () => clearTimeout(timer);
    }, [address, hasClosedTrades]);
}

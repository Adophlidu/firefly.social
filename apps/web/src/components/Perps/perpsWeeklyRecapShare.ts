import { FileMimeType } from '@dimensiondev/enums';
import { SITE_URL } from '@dimensiondev/envs/web';
import { plural, t } from '@lingui/core/macro';

import { fetchPerpsShareIdentity, openPerpsTradeCompose } from '#/components/Perps/perpsTradeShare.js';
import { openComposeModal } from '#/controllers/openComposeModal.js';
import type { PerpsWeeklyRecap } from '#/helpers/perps/buildPerpsWeeklyRecap.js';
import {
    formatPerpsShareRoe,
    PERPS_RECAP_SHARE_IMAGE_FILE_NAME,
    toPerpsRecapShareLink,
} from '#/helpers/perpsShareImage.js';
import { createLocalMediaObject } from '#/helpers/resolveMediaObjectUrl.js';
import { fetchPerpsShareImage } from '#/services/fetchPerpsShareImage.js';

/** Renders the recap card on the server. Only the recap's counts and percentages are sent. */
export async function fetchPerpsRecapShareImage(recap: PerpsWeeklyRecap, address: string): Promise<Blob> {
    const identity = await fetchPerpsShareIdentity(address);
    return fetchPerpsShareImage({
        variant: 'recap',
        closedTrades: recap.closedTrades,
        winRate: recap.winRate,
        longShare: recap.longShare,
        mostTradedCoin: recap.mostTradedCoin,
        bestTrade: recap.bestTrade,
        weekReturn: recap.weekReturn,
        endTime: recap.endTime,
        identity,
    });
}

/** The prefilled post: percentages and counts only, like the card. */
function toPerpsRecapShareText(recap: PerpsWeeklyRecap): string {
    const trades = plural(recap.closedTrades, { one: '# closed trade', other: '# closed trades' });
    const winRate = `${recap.winRate}%`;
    return recap.weekReturn === undefined
        ? t`My week in Perps on Firefly: ${trades}, ${winRate} win rate.`
        : t`My week in Perps on Firefly: ${formatPerpsShareRoe(recap.weekReturn)} over ${trades}, ${winRate} win rate.`;
}

/**
 * Opens the composer with the recap card attached: a Take on the most traded market when the
 * user can publish one (see `openPerpsTradeCompose`), otherwise a plain post with the link.
 */
export async function openPerpsRecapCompose(recap: PerpsWeeklyRecap, blob: Blob) {
    const file = new File([blob], PERPS_RECAP_SHARE_IMAGE_FILE_NAME, { type: blob.type || FileMimeType.PNG });
    const images = [createLocalMediaObject(file)];
    const text = toPerpsRecapShareText(recap);
    if (!recap.mostTradedCoin) {
        openComposeModal({ type: 'compose', chars: [text, ' \n\n', `${SITE_URL}/perpetuals`], images });
        return;
    }
    await openPerpsTradeCompose({
        coin: recap.mostTradedCoin,
        text,
        link: toPerpsRecapShareLink(recap.mostTradedCoin),
        images,
    });
}

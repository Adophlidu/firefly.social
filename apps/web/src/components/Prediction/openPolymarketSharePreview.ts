import { t } from '@lingui/core/macro';

import { openShareImageModal } from '#/controllers/openShareImageModal.js';
import { enqueueErrorMessage } from '#/helpers/enqueueMessage.js';
import {
    type PolymarketShareImagePayload,
    resolvePolymarketShareParams,
    SHARE_IMAGE_ASPECT_RATIO,
    SHARE_IMAGE_FILE_NAME,
} from '#/hooks/prediction/usePolymarketShareImageActions.js';
import { fetchPolymarketShareImage } from '#/services/fetchPolymarketShareImage.js';

// The preview shows a blob: object URL; revoke the previous one when a new card is generated so we
// don't leak (the modal owns no revoke hook, and at most one preview is open at a time).
let lastObjectUrl: string | null = null;

/**
 * FW-7696 "Share image" — render the card on the server and open the Copy / Download / Post
 * preview (AC-16).
 */
export async function openPolymarketSharePreview(payload: PolymarketShareImagePayload, onPost: () => void) {
    try {
        const params = await resolvePolymarketShareParams(payload);
        const blob = await fetchPolymarketShareImage(params);
        if (lastObjectUrl) URL.revokeObjectURL(lastObjectUrl);
        lastObjectUrl = URL.createObjectURL(blob);
        // Routed through the controller so the deferred AppModals cluster mounts
        // before the open event fires (see controllers/dispatchModalEvent.ts).
        openShareImageModal({
            imageUrl: lastObjectUrl,
            aspectRatio: SHARE_IMAGE_ASPECT_RATIO,
            fileName: SHARE_IMAGE_FILE_NAME,
            enableCopy: true,
            onPost,
        });
    } catch {
        enqueueErrorMessage(t`Failed to generate the share image. Please try again.`);
    }
}

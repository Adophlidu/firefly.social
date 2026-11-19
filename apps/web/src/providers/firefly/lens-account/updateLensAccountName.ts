import { type FireflyResponse, resolveFireflyResponseData } from '@dimensiondev/utils/resolveFireflyResponseData';
import urlcat from 'urlcat';

import { fireflySessionHolder } from '#/providers/firefly/SessionHolder.js';
import type { UpdateLensAccountV2NameResponse } from '#/providers/types/Firefly.js';
import { settings } from '#/settings/index.js';

interface UpdateLensAccountNameOptions {
    /** Display name for the Lens account metadata (required by the backend). */
    name: string;
    /** Avatar URL for the Lens account metadata; omitted keeps the current picture. */
    avatar?: string;
}

/**
 * Update the metadata (name, avatar) of the backend-managed Lens account bound to
 * the current Firefly account. The backend signs with the user's Privy EVM wallet,
 * sends the `setAccountMetadata` transaction and waits for it to be indexed, so this
 * can take several seconds. Fails with "Missing lens account" when none is bound.
 */
export async function updateLensAccountName(options: UpdateLensAccountNameOptions) {
    const url = urlcat(settings.FIREFLY_ROOT_URL, '/v2/lens_account/updateName');
    const response = await fireflySessionHolder.fetch<FireflyResponse<UpdateLensAccountV2NameResponse>>(url, {
        method: 'POST',
        body: JSON.stringify({
            name: options.name,
            avatar: options.avatar,
        }),
    });
    return resolveFireflyResponseData(response);
}

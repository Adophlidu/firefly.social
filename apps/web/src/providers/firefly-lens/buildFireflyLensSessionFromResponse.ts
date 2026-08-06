import { SEVEN_DAYS } from '@dimensiondev/constants/static';

import { FireflyLensSession } from '@/providers/firefly-lens/Session.js';
import type { CreateLensAccountV2Response, LensAccountV2StatusResponse } from '@/providers/types/Firefly.js';

/** Shared by `create` and `account` responses — both carry the same token/address fields when a session is live. */
export function buildFireflyLensSessionFromResponse(
    response: CreateLensAccountV2Response | LensAccountV2StatusResponse,
): FireflyLensSession | null {
    if (
        !response.lens_account ||
        !response.lens_access_token ||
        !response.lens_id_token ||
        !response.lens_refresh_token
    ) {
        return null;
    }

    const now = Date.now();
    return new FireflyLensSession(
        response.lens_account,
        response.lens_access_token,
        now,
        now + SEVEN_DAYS,
        response.lens_refresh_token,
        response.lens_account,
        response.lens_id_token,
    );
}

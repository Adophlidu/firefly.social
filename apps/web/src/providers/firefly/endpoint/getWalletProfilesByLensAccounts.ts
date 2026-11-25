import type { Response } from '@dimensiondev/types/firefly';
import { resolveFireflyResponseData } from '@dimensiondev/utils/resolveFireflyResponseData';
import urlcat from 'urlcat';

import { fireflySessionHolder } from '#/providers/firefly/SessionHolder.js';
import type { WalletProfileInfo } from '#/providers/types/Firefly.js';
import { settings } from '#/settings/index.js';

/**
 * Firefly wallet profiles of Lens accounts, keyed by the lowercase account
 * address; an account Firefly does not know maps to null. The endpoint takes a
 * list, so one request covers every author on screen.
 */
export async function getWalletProfilesByLensAccounts(
    lensAccounts: string[],
): Promise<Record<string, WalletProfileInfo | null>> {
    const url = urlcat(settings.FIREFLY_ROOT_URL, '/v2/wallet/profileinfo/list');
    const response = await fireflySessionHolder.fetch<
        Response<{ lensProfileId?: Array<Record<string, WalletProfileInfo | null>> | null }>
    >(url, {
        method: 'POST',
        body: JSON.stringify({ lensProfileId: lensAccounts.map((account) => account.toLowerCase()) }),
    });
    const entries = resolveFireflyResponseData(response)?.lensProfileId ?? [];
    const result: Record<string, WalletProfileInfo | null> = {};
    for (const entry of entries) {
        for (const [account, profile] of Object.entries(entry ?? {})) {
            result[account.toLowerCase()] = profile ?? null;
        }
    }

    return result;
}

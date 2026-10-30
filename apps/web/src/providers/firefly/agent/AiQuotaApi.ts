import { type FireflyResponse, resolveFireflyResponseData } from '@dimensiondev/utils/resolveFireflyResponseData';
import urlcat from 'urlcat';

import type { AiQuota, AiRedeemResult, AiRedemption, AiWhitelist } from '#/helpers/aiQuota.js';
import { fireflySessionHolder } from '#/providers/firefly/SessionHolder.js';
import { settings } from '#/settings/index.js';

// The server resolves the account from the Firefly token; no account id is sent.

export async function getAiQuota() {
    const response = await fireflySessionHolder.fetchWithSession<FireflyResponse<AiQuota>>(
        urlcat(settings.FIREFLY_ROOT_URL, '/v1/ai/quota'),
    );
    return resolveFireflyResponseData(response);
}

export async function getAiRedemptions() {
    const response = await fireflySessionHolder.fetchWithSession<FireflyResponse<{ items: AiRedemption[] }>>(
        urlcat(settings.FIREFLY_ROOT_URL, '/v1/ai/redemptions'),
    );
    return resolveFireflyResponseData(response);
}

export async function redeemAiCode(code: string) {
    const response = await fireflySessionHolder.fetchWithSession<FireflyResponse<AiRedeemResult>>(
        urlcat(settings.FIREFLY_ROOT_URL, '/v1/ai/redeem-code'),
        { method: 'POST', body: JSON.stringify({ code }) },
    );
    return resolveFireflyResponseData(response);
}

export async function getAiWhitelistStatus() {
    const response = await fireflySessionHolder.fetchWithSession<FireflyResponse<AiWhitelist>>(
        urlcat(settings.FIREFLY_ROOT_URL, '/v1/ai/whitelist/status'),
    );
    return resolveFireflyResponseData(response);
}

/** Idempotent: a repeat application keeps the current decision. */
export async function joinAiWhitelist() {
    const response = await fireflySessionHolder.fetchWithSession<FireflyResponse<AiWhitelist>>(
        urlcat(settings.FIREFLY_ROOT_URL, '/v1/ai/whitelist/join'),
        { method: 'POST', body: JSON.stringify({}) },
    );
    return resolveFireflyResponseData(response);
}

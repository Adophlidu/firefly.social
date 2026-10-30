import { aiQuotaClient } from '#/providers/firefly/agent/aiQuotaClient.js';

/** Always hits the network (force). Prefer `aiQuotaClient.getQuota()` for soft cached reads. */
export function getAiQuota() {
    return aiQuotaClient.getQuota({ force: true });
}

export function getAiRedemptions() {
    return aiQuotaClient.getRedemptions({ force: true }).then((items) => ({ items }));
}

export function redeemAiCode(code: string) {
    return aiQuotaClient.redeemCode(code);
}

export function getAiWhitelistStatus() {
    return aiQuotaClient.getWhitelistStatus();
}

/** Idempotent: a repeat application keeps the current decision. */
export function joinAiWhitelist() {
    return aiQuotaClient.joinWhitelist();
}

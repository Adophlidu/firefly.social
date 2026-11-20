import { aiQuotaClient } from '#/providers/firefly/agent/aiQuotaClient.js';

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

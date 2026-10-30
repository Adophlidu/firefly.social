import { FireflyApiError } from '@dimensiondev/utils/error';

import type { AiQuota } from '#/types.js';

/** Same normalization the server applies: trim, then upper-case. */
export function normalizeAiRedeemCode(code: string) {
    return code.trim().toUpperCase();
}

export function isValidAiRedeemCode(code: string) {
    return /^[A-Z0-9]{6}$/.test(code);
}

function toBigInt(value: string) {
    try {
        return BigInt(value);
    } catch {
        return 0n;
    }
}

/** Any granted quota unlocks chat, even when spent or overdrawn. */
export function hasAiAccess(quota: AiQuota | undefined) {
    return !!quota && toBigInt(quota.totalCredits) > 0n;
}

/** Share of the granted quota already spent, as shown in chat settings, and whether chat is out of it. */
export function resolveAiQuotaUsage(quota: AiQuota) {
    const total = toBigInt(quota.totalCredits);
    const remaining = toBigInt(quota.remainingCredits);
    const limitReached = remaining <= 0n;
    if (limitReached || total <= 0n) return { usedPercent: 100, limitReached };
    const used = remaining > total ? 0n : total - remaining;
    const percent = Number((used * 100n + total - 1n) / total);
    // Never show 100% while some quota is still usable.
    return { usedPercent: Math.min(percent, 99), limitReached };
}

/** Errors that carry a response body string (e.g. apps/web `FetchError`). */
function hasResponseText(error: unknown): error is { text: string } {
    return (
        typeof error === 'object' &&
        error !== null &&
        'text' in error &&
        typeof (error as { text: unknown }).text === 'string'
    );
}

/** The backend business code of a failed AI quota request, if the error carries one. */
export function resolveAiQuotaErrorCode(error: unknown): number | undefined {
    if (error instanceof FireflyApiError) return error.code;
    if (!hasResponseText(error)) return;
    try {
        const body = JSON.parse(error.text) as { code?: unknown };
        return typeof body.code === 'number' ? body.code : undefined;
    } catch {
        return;
    }
}

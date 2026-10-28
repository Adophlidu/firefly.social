import { FireflyApiError } from '@dimensiondev/utils/error';

import { FetchError } from '#/constants/error.js';

/** Amounts are decimal integer strings; compare them as BigInt, never as number. */
export interface AiQuota {
    totalCredits: string;
    remainingCredits: string;
    usedCredits: string;
}

export interface AiRedeemResult {
    credits: number;
    expiresAt: string;
    redeemedAt: string;
    alreadyRedeemed: boolean;
}

export enum AiWhitelistStatus {
    Pending = 'pending',
    Approved = 'approved',
    Rejected = 'rejected',
}

export interface AiWhitelist {
    account_id: string;
    /** `null` until the account applies. */
    status: AiWhitelistStatus | null;
    comment: string | null;
}

export enum AiQuotaErrorCode {
    BadRequest = 1001,
    InvalidCode = 2710,
    Timeout = 2711,
    RateLimited = 2712,
}

export const AI_REDEEM_CODE_LENGTH = 6;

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

/** Share of the granted quota still left, as shown in chat settings, and whether chat is out of it. */
export function resolveAiQuotaRemaining(quota: AiQuota) {
    const total = toBigInt(quota.totalCredits);
    const remaining = toBigInt(quota.remainingCredits);
    const limitReached = remaining <= 0n;
    if (limitReached || total <= 0n) return { remainingPercent: 0, limitReached };
    const percent = Number(((remaining > total ? total : remaining) * 100n) / total);
    // Never show 0% while some quota is still usable.
    return { remainingPercent: Math.max(percent, 1), limitReached };
}

/** The backend business code of a failed AI quota request, if the error carries one. */
export function resolveAiQuotaErrorCode(error: unknown): number | undefined {
    if (error instanceof FireflyApiError) return error.code;
    if (!(error instanceof FetchError)) return;
    try {
        const body = JSON.parse(error.text) as { code?: unknown };
        return typeof body.code === 'number' ? body.code : undefined;
    } catch {
        return;
    }
}

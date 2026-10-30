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

export type AiRedemptionSource = 'invitation' | 'admin';

/** One invitation redeem or admin grant from GET /v1/ai/redemptions. */
export interface AiRedemption {
    /** Invitation code; null for admin grants. */
    code: string | null;
    source: AiRedemptionSource;
    /** Decimal integer string, same style as AiQuota amounts. */
    credits: string;
    redeemedAt: string;
    /** Null only for non-expiring admin grants. */
    expiresAt: string | null;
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
    /** Invitation code has expired (POST /v1/ai/redeem-code). */
    ExpiredCode = 2717,
}

export const AI_REDEEM_CODE_LENGTH = 6;

import { ClientError } from 'eve/client';

/** Agent business codes that stop the composer instead of showing a turn failure. */
export enum QuotaBlock {
    InsufficientCredits = 'insufficient_credits',
    NotEligible = 'ai_not_eligible',
    Unavailable = 'quota_unavailable',
    AccountUnavailable = 'account_unavailable',
}

const STATUS_BY_BLOCK: Record<QuotaBlock, number> = {
    [QuotaBlock.InsufficientCredits]: 402,
    [QuotaBlock.NotEligible]: 403,
    [QuotaBlock.Unavailable]: 503,
    [QuotaBlock.AccountUnavailable]: 403,
};

function isQuotaBlock(code: string | undefined): code is QuotaBlock {
    return !!code && Object.values<string>(QuotaBlock).includes(code);
}

/** The quota block a failed request or turn reports, if any. A `turn.failed` carries its code as the error name. */
export function resolveQuotaBlock(error: Error | undefined): QuotaBlock | null {
    if (!error) return null;
    if (error instanceof ClientError) {
        return isQuotaBlock(error.code) && STATUS_BY_BLOCK[error.code] === error.status ? error.code : null;
    }
    return isQuotaBlock(error.name) ? error.name : null;
}

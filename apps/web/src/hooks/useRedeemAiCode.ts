import { useAsyncFn } from '@dimensiondev/hooks/useAsyncFn';
import { useLingui } from '@lingui/react/macro';

import { AiQuotaErrorCode, type AiRedeemResult, resolveAiQuotaErrorCode } from '#/helpers/aiQuota.js';
import { enqueueErrorMessage } from '#/helpers/enqueueMessage.js';
import { invalidateAiQuota, invalidateAiRedemptions } from '#/hooks/useChatAccess.js';
import { redeemAiCode } from '#/providers/firefly/agent/AiQuotaApi.js';

export type RedeemAiCodeOutcome =
    | { ok: true; result: AiRedeemResult }
    | { ok: false; clearInput: boolean; message: string };

/**
 * Redeems an invite code and refetches the quota. Resolves `{ ok: true, result }` on
 * success (first or repeat redemption). On failure, resolves `{ ok: false, clearInput, message }`
 * (`clearInput` is true for invalid/expired codes) and shows `message` as a toast unless `silent`.
 */
export function useRedeemAiCode(options?: { silent?: boolean }) {
    const { t } = useLingui();
    const silent = options?.silent === true;

    return useAsyncFn(
        async (code: string): Promise<RedeemAiCodeOutcome> => {
            try {
                const result = await redeemAiCode(code);
                // The code is spent; a failed refresh must not report the redeem as failed.
                await Promise.allSettled([invalidateAiQuota(), invalidateAiRedemptions()]);
                return { ok: true, result };
            } catch (error) {
                const fail = (message: string, clearInput: boolean, report = false) => {
                    if (!silent) enqueueErrorMessage(message, report ? { error } : { noReport: true });
                    return { ok: false, clearInput, message } as const;
                };
                switch (resolveAiQuotaErrorCode(error)) {
                    case AiQuotaErrorCode.InvalidCode:
                    case AiQuotaErrorCode.ExpiredCode:
                    case AiQuotaErrorCode.BadRequest:
                        return fail(t`Invalid or expired invite code. Please try again.`, true);
                    case AiQuotaErrorCode.RateLimited:
                        return fail(t`Too many attempts. Please wait a minute and try again.`, false);
                    case AiQuotaErrorCode.Timeout:
                        return fail(t`The request timed out. Please try again with the same code.`, false);
                    default:
                        return fail(t`Failed to verify the invite code.`, false, true);
                }
            }
        },
        [t, silent],
    );
}

import { useAsyncFn } from '@dimensiondev/hooks/useAsyncFn';
import { useLingui } from '@lingui/react/macro';

import { AiQuotaErrorCode, type AiRedeemResult, resolveAiQuotaErrorCode } from '#/helpers/aiQuota.js';
import { enqueueErrorMessage } from '#/helpers/enqueueMessage.js';
import { invalidateAiQuota, invalidateAiRedemptions } from '#/hooks/useChatAccess.js';
import { redeemAiCode } from '#/providers/firefly/agent/AiQuotaApi.js';

export type RedeemAiCodeOutcome = { ok: true; result: AiRedeemResult } | { ok: false; clearInput: boolean };

/**
 * Redeems an invite code and refetches the quota. Resolves `{ ok: true, result }` on
 * success (first or repeat redemption). On failure, shows a toast and resolves
 * `{ ok: false, clearInput }` — `clearInput` is true for invalid/expired codes.
 */
export function useRedeemAiCode() {
    const { t } = useLingui();

    return useAsyncFn(
        async (code: string): Promise<RedeemAiCodeOutcome> => {
            try {
                const result = await redeemAiCode(code);
                await Promise.all([invalidateAiQuota(), invalidateAiRedemptions()]);
                return { ok: true, result };
            } catch (error) {
                switch (resolveAiQuotaErrorCode(error)) {
                    case AiQuotaErrorCode.InvalidCode:
                    case AiQuotaErrorCode.ExpiredCode:
                    case AiQuotaErrorCode.BadRequest:
                        enqueueErrorMessage(t`Invalid or expired invite code. Please try again.`, { noReport: true });
                        return { ok: false, clearInput: true };
                    case AiQuotaErrorCode.RateLimited:
                        enqueueErrorMessage(t`Too many attempts. Please wait a minute and try again.`, {
                            noReport: true,
                        });
                        return { ok: false, clearInput: false };
                    case AiQuotaErrorCode.Timeout:
                        enqueueErrorMessage(t`The request timed out. Please try again with the same code.`, {
                            noReport: true,
                        });
                        return { ok: false, clearInput: false };
                    default:
                        enqueueErrorMessage(t`Failed to verify the invite code.`, { error });
                        return { ok: false, clearInput: false };
                }
            }
        },
        [t],
    );
}

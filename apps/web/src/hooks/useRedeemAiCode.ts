import { useAsyncFn } from '@dimensiondev/hooks/useAsyncFn';
import { useLingui } from '@lingui/react/macro';

import { AiQuotaErrorCode, resolveAiQuotaErrorCode } from '#/helpers/aiQuota.js';
import { enqueueErrorMessage } from '#/helpers/enqueueMessage.js';
import { invalidateAiQuota, invalidateAiRedemptions } from '#/hooks/useChatAccess.js';
import { redeemAiCode } from '#/providers/firefly/agent/AiQuotaApi.js';

/**
 * Redeems an invite code and refetches the quota. Resolves the result on success
 * (first or repeat redemption) and `null` after showing the failure toast.
 */
export function useRedeemAiCode() {
    const { t } = useLingui();

    return useAsyncFn(
        async (code: string) => {
            try {
                const result = await redeemAiCode(code);
                await Promise.all([invalidateAiQuota(), invalidateAiRedemptions()]);
                return result;
            } catch (error) {
                switch (resolveAiQuotaErrorCode(error)) {
                    case AiQuotaErrorCode.InvalidCode:
                    case AiQuotaErrorCode.BadRequest:
                        enqueueErrorMessage(t`Invalid or expired invite code. Please try again.`, { noReport: true });
                        break;
                    case AiQuotaErrorCode.RateLimited:
                        enqueueErrorMessage(t`Too many attempts. Please wait a minute and try again.`, {
                            noReport: true,
                        });
                        break;
                    case AiQuotaErrorCode.Timeout:
                        enqueueErrorMessage(t`The request timed out. Please try again with the same code.`, {
                            noReport: true,
                        });
                        break;
                    default:
                        enqueueErrorMessage(t`Failed to verify the invite code.`, { error });
                }
                return null;
            }
        },
        [t],
    );
}

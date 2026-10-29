import { STATUS } from '@dimensiondev/enums';
import { envs } from '@dimensiondev/envs/web';
import { useQuery } from '@tanstack/react-query';
import { throttle } from 'lodash-es';

import { queryClient } from '#/configs/queryClient.js';
import { hasAiAccess } from '#/helpers/aiQuota.js';
import { useCurrentFireflyAccountUID } from '#/hooks/useCurrentFireflyAccountUID.js';
import { useIsLoginFirefly } from '#/hooks/useIsLoginFirefly.js';
import { getAiQuota } from '#/providers/firefly/agent/AiQuotaApi.js';

const AI_QUOTA_QUERY_KEY = 'ai-quota';

/** Refetch after login, a redeem, or a finished AI turn; never patch the balance locally. */
export function invalidateAiQuota() {
    return queryClient.invalidateQueries({ queryKey: [AI_QUOTA_QUERY_KEY] });
}

const throttledInvalidateAiQuota = throttle(() => void invalidateAiQuota(), 60_000);

/** Chat's usage checks (entry, send, finished turn): at most one refetch a minute, the last one deferred, not dropped. */
export function refreshAiQuota() {
    throttledInvalidateAiQuota();
}

export function useAiQuota() {
    const isLogin = useIsLoginFirefly();
    const fireflyUID = useCurrentFireflyAccountUID();
    const isChatEnabled = envs.external.NEXT_PUBLIC_CHAT === STATUS.Enabled;

    const query = useQuery({
        queryKey: [AI_QUOTA_QUERY_KEY, fireflyUID],
        queryFn: getAiQuota,
        enabled: isChatEnabled && isLogin,
    });

    return { ...query, isLogin };
}

export function useChatAccess() {
    const { data, isLoading, isLogin } = useAiQuota();
    return { isLogin, hasAccess: hasAiAccess(data), isLoading };
}

export function useHasChatAccess() {
    return useChatAccess().hasAccess;
}

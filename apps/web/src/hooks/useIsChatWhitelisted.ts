import { STATUS } from '@dimensiondev/enums';
import { envs } from '@dimensiondev/envs/web';
import { useQuery } from '@tanstack/react-query';

import { STALE_TIMES } from '#/constants/query.js';
import { isHardcodedChatWhitelisted } from '#/helpers/chatAccess.js';
import { useCurrentFireflyAccountUID } from '#/hooks/useCurrentFireflyAccountUID.js';
import { useIsLoginFirefly } from '#/hooks/useIsLoginFirefly.js';
import { getChatAccess } from '#/libs/ChatAccessApi.js';

export const CHAT_ACCESS_QUERY_KEY = 'chat-access';

export function useChatAccess() {
    const isLogin = useIsLoginFirefly();
    const fireflyUID = useCurrentFireflyAccountUID();
    const isChatEnabled = envs.external.NEXT_PUBLIC_CHAT === STATUS.Enabled;
    const isHardcoded = isChatEnabled && isHardcodedChatWhitelisted(fireflyUID);

    const { data, isLoading } = useQuery({
        queryKey: [CHAT_ACCESS_QUERY_KEY, fireflyUID],
        queryFn: async () => (await getChatAccess()).whitelisted,
        // The server resolves the UID from the token, so older sessions without a payload UID still work.
        enabled: isChatEnabled && !isHardcoded && isLogin,
        staleTime: STALE_TIMES.INFINITY,
    });

    return {
        isLogin,
        fireflyUID,
        isWhitelisted: isHardcoded || data === true,
        isLoading,
    };
}

export function useIsChatWhitelisted() {
    return useChatAccess().isWhitelisted;
}

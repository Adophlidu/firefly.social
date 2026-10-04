import { IS_PRODUCTION } from '@dimensiondev/constants';
import { STATUS } from '@dimensiondev/enums';
import { envs } from '@dimensiondev/envs/web';
import { useQuery } from '@tanstack/react-query';

import { STALE_TIMES } from '#/constants/query.js';
import { canInviteToChat } from '#/helpers/chatInvites.js';
import { useCurrentFireflyAccountUID } from '#/hooks/useCurrentFireflyAccountUID.js';
import { getChatAccess } from '#/libs/ChatAccessApi.js';

export const CHAT_ACCESS_QUERY_KEY = 'chat-access';

export function useChatAccess() {
    const fireflyUID = useCurrentFireflyAccountUID();
    const isChatEnabled = envs.external.NEXT_PUBLIC_CHAT === STATUS.Enabled;
    // The whitelist only applies on production; every other environment is open to everyone.
    const isOpen = isChatEnabled && !IS_PRODUCTION;
    const isHardcoded = isChatEnabled && canInviteToChat(fireflyUID);

    const { data, isLoading } = useQuery({
        queryKey: [CHAT_ACCESS_QUERY_KEY, fireflyUID],
        queryFn: async () => (await getChatAccess()).whitelisted,
        enabled: isChatEnabled && !isOpen && !isHardcoded && !!fireflyUID,
        staleTime: STALE_TIMES.INFINITY,
    });

    return {
        isWhitelisted: isOpen || isHardcoded || data === true,
        isLoading,
    };
}

export function useIsChatWhitelisted() {
    return useChatAccess().isWhitelisted;
}

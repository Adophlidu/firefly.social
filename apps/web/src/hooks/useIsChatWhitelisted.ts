import { STATUS } from '@dimensiondev/enums';
import { envs } from '@dimensiondev/envs/web';

import { CHAT_WHITELIST_UID_SET } from '#/constants/chatWhitelist.js';
import { useCurrentFireflyAccountUID } from '#/hooks/useCurrentFireflyAccountUID.js';

export function useIsChatWhitelisted() {
    const fireflyUID = useCurrentFireflyAccountUID();
    return envs.external.NEXT_PUBLIC_CHAT === STATUS.Enabled && !!fireflyUID && CHAT_WHITELIST_UID_SET.has(fireflyUID);
}

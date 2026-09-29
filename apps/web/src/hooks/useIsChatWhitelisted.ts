import { IS_PRODUCTION } from '@dimensiondev/constants';
import { STATUS } from '@dimensiondev/enums';
import { envs } from '@dimensiondev/envs/web';

import { CHAT_WHITELIST_UID_SET } from '#/constants/chatWhitelist.js';
import { useCurrentFireflyAccountUID } from '#/hooks/useCurrentFireflyAccountUID.js';

export function useIsChatWhitelisted() {
    const fireflyUID = useCurrentFireflyAccountUID();
    if (envs.external.NEXT_PUBLIC_CHAT !== STATUS.Enabled) return false;
    // The whitelist only applies on production; every other environment is open to everyone.
    if (!IS_PRODUCTION) return true;
    return !!fireflyUID && CHAT_WHITELIST_UID_SET.has(fireflyUID);
}

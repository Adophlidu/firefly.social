import { WatchType } from '@dimensiondev/enums';
import { isValidAddress } from '@dimensiondev/web3/utils/isValidAddress';

import type { FireflyDisplayInfo } from '#/providers/types/Firefly.js';

export function getEnsNameFromDisplayInfo(data: { displayInfo?: FireflyDisplayInfo }) {
    if (data.displayInfo?.type !== WatchType.Wallet) return undefined;
    const handle = data.displayInfo.handle?.trim();
    if (!handle || isValidAddress(handle, false)) return undefined;
    return handle;
}

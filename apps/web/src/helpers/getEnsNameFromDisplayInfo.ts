import { WatchType } from '@dimensiondev/enums';

import type { FireflyDisplayInfo } from '#/providers/types/Firefly.js';

export function getEnsNameFromDisplayInfo(data: { displayInfo?: FireflyDisplayInfo }) {
    if (data.displayInfo?.type !== WatchType.Wallet) return undefined;
    return data.displayInfo.handle || undefined;
}

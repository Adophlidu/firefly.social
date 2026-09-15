import type { FireflyDisplayInfo } from '#/providers/types/Firefly.js';

export function getWalletProfileAvatar(displayInfo?: FireflyDisplayInfo) {
    return displayInfo?.avatar ?? undefined;
}

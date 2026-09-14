import type { FireflyDisplayInfo } from '#/providers/types/Firefly.js';

export function getEnsNameFromDisplayInfo(data: { displayInfo?: FireflyDisplayInfo }) {
    return data.displayInfo?.ensHandle || undefined;
}

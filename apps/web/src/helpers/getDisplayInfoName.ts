import type { FireflyDisplayInfo } from '#/providers/types/Firefly.js';

/** `type: firefly` identities carry the numeric account uid in `handle`, so the readable `name` wins. */
export function getDisplayInfoName(displayInfo?: FireflyDisplayInfo | null) {
    return displayInfo?.name || displayInfo?.handle || undefined;
}

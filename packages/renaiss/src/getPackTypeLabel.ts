import { CardPackType } from '#/types.js';

export type PackTypeLabel = 'limited' | 'infinite';

/** `v3-limited` packs are "Limited"; every other pack type is "Infinite". */
export function getPackTypeLabel(packType: string | null | undefined): PackTypeLabel {
    return packType === CardPackType.V3Limited ? 'limited' : 'infinite';
}

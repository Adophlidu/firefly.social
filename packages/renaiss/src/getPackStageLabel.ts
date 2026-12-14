import { CardPackStage } from '#/types.js';

export type PackStageLabel = 'live' | 'sold-out' | 'upcoming' | 'archived';

/** Maps a pack `stage` to its tag; unknown stages count as archived (hidden from Live Gacha). */
export function getPackStageLabel(stage: string | null | undefined): PackStageLabel {
    switch (stage) {
        case CardPackStage.Active:
            return 'live';
        case CardPackStage.SoldOutOrRestocking:
            return 'sold-out';
        case CardPackStage.Countdown:
            return 'upcoming';
        default:
            return 'archived';
    }
}

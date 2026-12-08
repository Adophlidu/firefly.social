/**
 * Window events of the Christmas skin's atmosphere. Anything may fire them; the snowfall listens.
 *
 * `window.dispatchEvent(new CustomEvent(FESTIVE_BLIZZARD_EVENT, { detail: { durationMs: 4000 } }))`
 * whips the snow into a short "snow globe" blizzard: density and wind ramp up smoothly, hold, then
 * settle back. Ignored under prefers-reduced-motion and on calm (trading) routes.
 */
export const FESTIVE_BLIZZARD_EVENT = 'firefly-festive-blizzard';

export interface FestiveBlizzardDetail {
    /** How long the storm holds before it settles, ramps excluded. Clamped to 0.5 s – 12 s. */
    durationMs?: number;
}

export const FESTIVE_BLIZZARD_DEFAULT_MS = 3500;
export const FESTIVE_BLIZZARD_MAX_MS = 12_000;

export function readBlizzardDuration(detail: unknown): number {
    const value =
        typeof detail === 'object' && detail !== null ? (detail as FestiveBlizzardDetail).durationMs : undefined;
    if (typeof value !== 'number' || !Number.isFinite(value)) return FESTIVE_BLIZZARD_DEFAULT_MS;
    return Math.min(FESTIVE_BLIZZARD_MAX_MS, Math.max(500, value));
}

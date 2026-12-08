/**
 * Score of the Christmas skin's synthesized sounds: which partials play, when and how loud. The
 * Web Audio plumbing lives in `useFestiveSound`; these are plain data so they can be tested.
 */

export type FestiveSoundName = 'like' | 'publish' | 'blizzard';

/** Kept low: the sounds decorate, they must never be louder than a notification. */
export const FESTIVE_MASTER_GAIN = 0.1;
export const FESTIVE_LIKE_MIN_INTERVAL_MS = 120;

export interface FestiveTone {
    frequency: number;
    type: 'sine' | 'triangle';
    /** Seconds after the sound starts. */
    offset: number;
    /** Peak gain before the master gain. */
    peak: number;
    /** Seconds of exponential decay after the attack. */
    decay: number;
    attack: number;
}

export interface FestiveNoise {
    offset: number;
    duration: number;
    peak: number;
    /** Band-pass centre sweep in Hz. */
    fromHz: number;
    toHz: number;
    q: number;
}

export interface FestiveScore {
    tones: FestiveTone[];
    noises: FestiveNoise[];
}

/** Returns `true` when at least `minIntervalMs` passed since the last accepted call. */
export function createRateLimiter(minIntervalMs: number) {
    let last = Number.NEGATIVE_INFINITY;
    return (now: number) => {
        if (now - last < minIntervalMs) return false;
        last = now;
        return true;
    };
}

/** Glass/sleigh-bell chime: a fundamental with two slightly detuned inharmonic partials. */
function chime(base: number, offset: number, peak: number, decay = 0.4): FestiveTone[] {
    return [
        { frequency: base, type: 'sine', offset, peak, decay, attack: 0.004 },
        { frequency: base * 2.76 + 3, type: 'sine', offset, peak: peak * 0.35, decay: decay * 0.6, attack: 0.003 },
        { frequency: base * 5.4 - 4, type: 'triangle', offset, peak: peak * 0.12, decay: decay * 0.35, attack: 0.002 },
    ];
}

// C6, E6, G6, C7: a celesta-like rising major arpeggio.
const ARPEGGIO = [1046.5, 1318.5, 1568, 2093];

export function festiveScore(name: FestiveSoundName, random: () => number = Math.random): FestiveScore {
    switch (name) {
        case 'like':
            // A little pitch jitter so a run of likes does not sound mechanical.
            return { tones: chime(1568 * (0.98 + random() * 0.04), 0, 0.5), noises: [] };
        case 'publish':
            return {
                tones: ARPEGGIO.slice(0, 3)
                    .flatMap((frequency, index) => chime(frequency, index * 0.085, 0.42, 0.5))
                    .concat(chime(ARPEGGIO[3], 0.255, 0.3, 0.7)),
                noises: [],
            };
        case 'blizzard':
            return {
                tones: [],
                noises: [{ offset: 0, duration: 2.4, peak: 0.55, fromHz: 380, toHz: 1500, q: 0.8 }],
            };
        default:
            return { tones: [], noises: [] };
    }
}

/** Seconds until the last partial or noise of a score has decayed, to schedule clean-up. */
export function festiveScoreDuration(score: FestiveScore): number {
    const tones = score.tones.map((tone) => tone.offset + tone.attack + tone.decay);
    const noises = score.noises.map((noise) => noise.offset + noise.duration);
    return Math.max(0, ...tones, ...noises);
}

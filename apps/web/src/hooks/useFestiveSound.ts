import { useCallback, useEffect } from 'react';

import {
    createRateLimiter,
    FESTIVE_LIKE_MIN_INTERVAL_MS,
    FESTIVE_MASTER_GAIN,
    type FestiveNoise,
    festiveScore,
    festiveScoreDuration,
    type FestiveSoundName,
    type FestiveTone,
} from '#/helpers/festiveSound.js';
import { useFestiveSkin } from '#/hooks/useFestiveSkin.js';
import { useFestiveSkinStore } from '#/store/useFestiveSkinStore.js';

// One AudioContext for the whole page, shared by every caller of the hook and closed when the last
// one unmounts: browsers cap the number of live contexts and each holds an audio thread.
let context: AudioContext | null = null;
let master: GainNode | null = null;
let noiseBuffer: AudioBuffer | null = null;
let users = 0;
const allowLike = createRateLimiter(FESTIVE_LIKE_MIN_INTERVAL_MS);

function getContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;

    try {
        if (!context) {
            const Ctor: typeof AudioContext | undefined =
                window.AudioContext ??
                (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
            if (!Ctor) return null;
            context = new Ctor();
            master = context.createGain();
            master.gain.value = FESTIVE_MASTER_GAIN;
            master.connect(context.destination);
        }
        // Autoplay policy: a context created outside a gesture starts suspended. Resuming inside the
        // click that triggers a sound unlocks it; elsewhere the promise rejects and we stay silent.
        if (context.state === 'suspended') void context.resume().catch(() => undefined);
        return context;
    } catch {
        return null;
    }
}

function closeContext() {
    const closing = context;
    context = null;
    master = null;
    noiseBuffer = null;
    void closing?.close().catch(() => undefined);
}

function getNoiseBuffer(ctx: AudioContext) {
    if (noiseBuffer) return noiseBuffer;
    const length = Math.floor(ctx.sampleRate * 2.5);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let index = 0; index < length; index += 1) data[index] = Math.random() * 2 - 1;

    noiseBuffer = buffer;
    return buffer;
}

function playTone(ctx: AudioContext, output: AudioNode, start: number, tone: FestiveTone) {
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.type = tone.type;
    oscillator.frequency.value = tone.frequency;
    const at = start + tone.offset;
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(tone.peak, at + tone.attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + tone.attack + tone.decay);
    oscillator.connect(gain).connect(output);
    oscillator.start(at);
    oscillator.stop(at + tone.attack + tone.decay + 0.05);
}

function playNoise(ctx: AudioContext, output: AudioNode, start: number, noise: FestiveNoise) {
    const source = ctx.createBufferSource();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    source.buffer = getNoiseBuffer(ctx);
    filter.type = 'bandpass';
    filter.Q.value = noise.q;
    const at = start + noise.offset;
    const end = at + noise.duration;
    filter.frequency.setValueAtTime(noise.fromHz, at);
    filter.frequency.exponentialRampToValueAtTime(noise.toHz, end);
    // Swell in over the first third, fade out over the rest: a gust, not a click.
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(noise.peak, at + noise.duration / 3);
    gain.gain.exponentialRampToValueAtTime(0.0001, end);
    source.connect(filter).connect(gain).connect(output);
    source.start(at);
    source.stop(end + 0.05);
}

function playScore(name: FestiveSoundName) {
    if (name === 'like' && !allowLike(performance.now())) return;
    const ctx = getContext();
    if (!ctx || !master || ctx.state === 'closed') return;
    const score = festiveScore(name);
    if (!festiveScoreDuration(score)) return;
    const start = ctx.currentTime + 0.01;
    for (const tone of score.tones) playTone(ctx, master, start, tone);

    for (const noise of score.noises) playNoise(ctx, master, start, noise);
}

/**
 * `play(name)` for the Christmas skin's synthesized sounds. A no-op unless the skin is on AND the
 * visitor turned sound on in settings (off by default). Never throws: no Web Audio means silence.
 */
export function useFestiveSound() {
    const active = useFestiveSkin();
    const sound = useFestiveSkinStore.use.sound();
    const enabled = active && sound;

    useEffect(() => {
        users += 1;
        return () => {
            users -= 1;
            if (users === 0) closeContext();
        };
    }, []);

    // While sound is on, the first click or key anywhere creates/unlocks the context, so a sound
    // fired later outside a gesture (the publish chime after an async post) can still play.
    useEffect(() => {
        if (!enabled) return;
        const unlock = () => {
            getContext();
        };
        window.addEventListener('pointerdown', unlock, { once: true, passive: true });
        window.addEventListener('keydown', unlock, { once: true, passive: true });
        return () => {
            window.removeEventListener('pointerdown', unlock);
            window.removeEventListener('keydown', unlock);
        };
    }, [enabled]);

    return useCallback(
        (name: FestiveSoundName) => {
            if (!enabled) return;

            try {
                playScore(name);
            } catch {
                // Decoration only.
            }
        },
        [enabled],
    );
}

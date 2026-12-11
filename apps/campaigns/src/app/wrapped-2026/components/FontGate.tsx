'use client';

import { useTranslations } from 'next-intl';
import { memo, useEffect, useState, type ReactNode } from 'react';

import { ChristmasHat } from '#/app/wrapped-2026/components/ChristmasHat.js';

/** Faces and weights the deck paints on first paint (cover + body copy). */
const FONT_LOADS = ['400 48px AB', '400 16px SG', '700 16px SG'] as const;

/** Fake minimum so the bar can fill and a few tips can cycle. */
const MIN_DISPLAY_MS = 2_800;

const LOAD_TIMEOUT_MS = 8_000;

const TIP_INTERVAL_MS = 700;

const TIP_KEYS = ['hats', 'posts', 'wrap', 'sleigh', 'list', 'deck'] as const;

function delay(ms: number) {
    return new Promise<void>((resolve) => {
        window.setTimeout(resolve, ms);
    });
}

async function waitForWrappedFonts() {
    if (typeof document === 'undefined' || !document.fonts?.load) return;

    await Promise.all(FONT_LOADS.map((spec) => document.fonts.load(spec)));
    await document.fonts.ready;

    const missing = FONT_LOADS.filter((spec) => !document.fonts.check(spec));
    if (missing.length > 0) {
        throw new Error(`Wrapped fonts not ready: ${missing.join(', ')}`);
    }
}

interface Props {
    children: ReactNode;
}

/** Keeps the deck hidden until Archivo Black and Space Grotesk are usable. */
export const FontGate = memo(function FontGate({ children }: Props) {
    const t = useTranslations();
    const [ready, setReady] = useState(false);
    const [tipIndex, setTipIndex] = useState(0);

    useEffect(() => {
        let cancelled = false;

        const reveal = () => {
            if (!cancelled) setReady(true);
        };

        const timeout = window.setTimeout(reveal, LOAD_TIMEOUT_MS);

        void Promise.all([waitForWrappedFonts().catch(() => undefined), delay(MIN_DISPLAY_MS)]).then(() => {
            window.clearTimeout(timeout);
            reveal();
        });

        return () => {
            cancelled = true;
            window.clearTimeout(timeout);
        };
    }, []);

    useEffect(() => {
        if (ready) return;

        const id = window.setInterval(() => {
            setTipIndex((i) => (i + 1) % TIP_KEYS.length);
        }, TIP_INTERVAL_MS);

        return () => window.clearInterval(id);
    }, [ready]);

    if (!ready) {
        return (
            <div className="font-gate" aria-busy="true" aria-live="polite">
                <ChristmasHat className="font-gate-hat sway" />
                <div className="font-gate-bar" aria-hidden>
                    <i />
                </div>
                <div className="font-gate-label">{t(`loading.tips.${TIP_KEYS[tipIndex]}`)}</div>
            </div>
        );
    }

    return children;
});

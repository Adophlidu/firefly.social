'use client';

import { memo, useEffect, useState, type ReactNode } from 'react';

import { ChristmasHat } from '#/app/wrapped-2026/components/ChristmasHat.js';

/** Faces and weights the deck paints on first paint (cover + body copy). */
const FONT_LOADS = ['400 48px AB', '400 16px SG', '700 16px SG'] as const;

const LOAD_TIMEOUT_MS = 8_000;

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
    const [ready, setReady] = useState(false);

    useEffect(() => {
        let cancelled = false;

        const reveal = () => {
            if (!cancelled) setReady(true);
        };

        const timeout = window.setTimeout(reveal, LOAD_TIMEOUT_MS);

        void waitForWrappedFonts()
            .then(() => {
                window.clearTimeout(timeout);
                reveal();
            })
            .catch(() => {
                // Keep the timeout as the only reveal path when load fails.
            });

        return () => {
            cancelled = true;
            window.clearTimeout(timeout);
        };
    }, []);

    if (!ready) {
        return (
            <div className="font-gate" aria-busy="true" aria-live="polite">
                <div className="font-gate-card">
                    <div className="font-gate-year-wrap">
                        <div className="font-gate-year">2026</div>
                        <ChristmasHat className="font-gate-hat sway" />
                    </div>
                    <div className="font-gate-label">
                        FIREFLY <span>WRAPPED</span>
                    </div>
                    <div className="font-gate-pill">圣诞版加载中</div>
                    <div className="font-gate-bar" aria-hidden>
                        <i />
                    </div>
                    <div className="font-gate-hint">戴好圣诞帽，马上开始 →</div>
                </div>
                <div className="font-gate-snow" aria-hidden>
                    <span style={{ left: '12%', animationDuration: '7s' }}>❄</span>
                    <span style={{ left: '48%', animationDuration: '9s', animationDelay: '-2s' }}>❄</span>
                    <span style={{ left: '78%', animationDuration: '8s', animationDelay: '-4s' }}>❄</span>
                </div>
            </div>
        );
    }

    return children;
});

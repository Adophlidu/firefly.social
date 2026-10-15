'use client';
import { useCallback, useState } from 'react';

import { PhoneApp } from '#/components/PhonePreview/PhoneApp.js';

const FLOW_ORDER = ['prediction', 'swap'] as const;
type FlowId = (typeof FLOW_ORDER)[number];

export function PhonePreview() {
    const [flow, setFlow] = useState<FlowId>('prediction');
    const [session, setSession] = useState(0);

    // Remount PhoneApp under a fresh key to cut to a different flow. Remounts
    // after the first session start pre-masked so the cut never flashes the new
    // screen's first frame. The cold page load stays unmasked. Re-selecting the
    // flow already playing is a no-op — it shouldn't restart the demo from scratch.
    function select(next: FlowId) {
        if (next === flow) return;
        setFlow(next);
        setSession((s) => s + 1);
    }

    // After one script finishes, advance the orbit card and remount. Cycles
    // prediction → swap → prediction … forever.
    const onDemoComplete = useCallback((finished: FlowId) => {
        const i = FLOW_ORDER.indexOf(finished);
        const next = FLOW_ORDER[(i + 1) % FLOW_ORDER.length];
        setFlow(next);
        setSession((s) => s + 1);
    }, []);

    return (
        <div className="experience">
            <div className="phone-stage">
                <button
                    className={`orbit-card orbit-market ${flow === 'prediction' ? 'orbit-card--active' : ''}`}
                    aria-pressed={flow === 'prediction'}
                    onClick={() => select('prediction')}
                >
                    <span className="orbit-label">A FRIEND’S CONVICTION</span>
                    <strong>What happens next?</strong>
                    <div>
                        <span>
                            Yes <b>68%</b>
                        </span>
                        <span>
                            No <b>32%</b>
                        </span>
                    </div>
                    <small>Discover a market in your feed</small>
                </button>
                <div className="modern-phone">
                    <div className="phone-island" />
                    <PhoneApp key={session} demoFlow={flow} onDemoComplete={onDemoComplete} startMasked={session > 0} />
                </div>
                <button
                    className={`orbit-card orbit-social ${flow === 'swap' ? 'orbit-card--active' : ''}`}
                    aria-pressed={flow === 'swap'}
                    onClick={() => select('swap')}
                >
                    <span className="orbit-label">GOOD MOVES TRAVEL</span>
                    <strong>See it. Trade it. Share it.</strong>
                    <div className="orbit-people">
                        <span className="orbit-trend">
                            <svg
                                viewBox="0 0 24 24"
                                width="20"
                                height="20"
                                fill="none"
                                stroke="#0cbb75"
                                strokeWidth="2.4"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                            >
                                <polyline
                                    className="orbit-trend-line"
                                    points="2 17 8.5 10.5 13.5 15.5 22 7"
                                    pathLength="1"
                                />
                                <polyline className="orbit-trend-arrow" points="-6 0 0 0 0 6" />
                            </svg>
                        </span>
                        <small>Your timeline, connected to onchain.</small>
                    </div>
                </button>
            </div>
        </div>
    );
}

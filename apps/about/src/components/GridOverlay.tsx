'use client';

import { useEffect, useState } from 'react';

import { GRID_BASELINE, GRID_COLUMNS, GRID_GUTTER, GRID_MARGIN, GRID_MAX_WIDTH } from '#/constants/layout.js';

/** Returns true when the keypress originated from a text-editing surface. */
function isTypingTarget(target: EventTarget | null): boolean {
    const el = target as HTMLElement | null;
    if (!el) return false;
    return el.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName);
}

const COLUMN_LINE = 'rgba(232,75,214,0.45)'; // crisp column edges
const COLUMN_FILL = 'rgba(232,75,214,0.06)'; // soft column body
const FRAME_LINE = 'rgba(124,107,255,0.55)'; // max-width frame edges
const BASELINE_LINE = 'rgba(124,107,255,0.10)'; // horizontal rhythm

/**
 * Refined design grid overlay. Press `g` to toggle. It renders, pixel-locked to
 * the `Container` geometry:
 *   • {@link GRID_COLUMNS} columns (soft fill) separated by real gutters
 *   • crisp hairlines on every column edge, with the column index labelled
 *   • a dashed frame at the {@link GRID_MAX_WIDTH} content box edges
 *   • a faint {@link GRID_BASELINE}px baseline rhythm for vertical alignment
 *
 * Drawn with native inline styles (not Panda) so its metrics are guaranteed
 * identical to the layout regardless of style extraction.
 */
export function GridOverlay() {
    const [visible, setVisible] = useState(false);

    useEffect(() => {
        function onKeyDown(event: KeyboardEvent) {
            if (event.metaKey || event.ctrlKey || event.altKey) return;
            if (event.key !== 'g' && event.key !== 'G') return;
            if (isTypingTarget(event.target)) return;
            setVisible((prev) => !prev);
        }
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, []);

    if (!visible) return null;

    return (
        <div
            aria-hidden
            style={{
                position: 'fixed',
                inset: 0,
                zIndex: 2147483000,
                pointerEvents: 'none',
            }}
        >
            {/* baseline rhythm — a single repeating gradient, full viewport */}
            <div
                style={{
                    position: 'absolute',
                    inset: 0,
                    backgroundImage: `repeating-linear-gradient(to bottom, ${BASELINE_LINE} 0, ${BASELINE_LINE} 1px, transparent 1px, transparent ${GRID_BASELINE}px)`,
                }}
            />

            {/* column grid — locked to Container geometry */}
            <div
                style={{
                    position: 'absolute',
                    inset: 0,
                    width: '100%',
                    height: '100%',
                    maxWidth: GRID_MAX_WIDTH,
                    marginInline: 'auto',
                    paddingInline: GRID_MARGIN,
                    display: 'grid',
                    gridTemplateColumns: `repeat(${GRID_COLUMNS}, 1fr)`,
                    gap: GRID_GUTTER,
                    boxSizing: 'border-box',
                    borderInline: `1px dashed ${FRAME_LINE}`,
                }}
            >
                {Array.from({ length: GRID_COLUMNS }).map((_, i) => (
                    <div
                        // eslint-disable-next-line react/no-array-index-key
                        key={i}
                        style={{
                            position: 'relative',
                            height: '100%',
                            background: COLUMN_FILL,
                            borderInline: `1px solid ${COLUMN_LINE}`,
                        }}
                    >
                        <span
                            style={{
                                position: 'absolute',
                                top: 8,
                                left: 0,
                                right: 0,
                                textAlign: 'center',
                                fontFamily: 'monospace',
                                fontSize: 10,
                                lineHeight: 1,
                                color: 'rgba(243,214,246,0.55)',
                            }}
                        >
                            {i + 1}
                        </span>
                    </div>
                ))}
            </div>

            {/* readout badge */}
            <div
                style={{
                    position: 'fixed',
                    left: 12,
                    bottom: 12,
                    padding: '6px 10px',
                    borderRadius: 8,
                    fontFamily: 'monospace',
                    fontSize: 11,
                    letterSpacing: '0.06em',
                    color: '#f3d6f6',
                    background: 'rgba(232,75,214,0.16)',
                    border: '1px solid rgba(232,75,214,0.35)',
                    backdropFilter: 'blur(6px)',
                }}
            >
                {GRID_COLUMNS} COL · {GRID_GUTTER}px GUTTER · {GRID_BASELINE}px BASELINE · PRESS G
            </div>
        </div>
    );
}

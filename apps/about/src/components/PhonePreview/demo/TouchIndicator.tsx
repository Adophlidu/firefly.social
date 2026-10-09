import { Box } from '#/styled-system/jsx/index.js';

import { C } from '#/fixtures/phonePreview/shared.js';

export interface TouchState {
    x: number;
    y: number;
    visible: boolean;
    /** Bumped on each tap to restart the ripple animation. */
    tapNonce: number;
    /** True while a tap is held down — shrinks the finger dot. */
    pressed: boolean;
    /** True during a swipe — the dot follows the finger with no glide easing. */
    dragging: boolean;
}

/**
 * Animated finger-touch indicator for the auto-play demo. A translucent dot
 * glides to the target (CSS transition on left/top) and emits a ripple ring on
 * each tap. Purely decorative — `pointer-events: none`.
 */
export function TouchIndicator({ touch }: { touch: TouchState }) {
    return (
        <Box
            position="absolute"
            style={{
                left: touch.x,
                top: touch.y,
                width: 0,
                height: 0,
                zIndex: 60,
                pointerEvents: 'none',
                opacity: touch.visible ? 1 : 0,
                transition: touch.dragging
                    ? 'opacity 0.25s ease'
                    : 'left 0.32s cubic-bezier(0.4,0,0.2,1), top 0.32s cubic-bezier(0.4,0,0.2,1), opacity 0.25s ease',
            }}
        >
            {/* ripple ring — restarts via key on every tap */}
            <Box
                key={touch.tapNonce}
                position="absolute"
                animation="ff-touch-tap 0.5s ease-out"
                style={{
                    left: -22,
                    top: -22,
                    width: 44,
                    height: 44,
                    borderRadius: '50%',
                    border: `2px solid ${C.pink}`,
                    opacity: 0,
                }}
            />
            {/* finger dot — shrinks while pressed */}
            <Box
                position="absolute"
                style={{
                    left: -15,
                    top: -15,
                    width: 30,
                    height: 30,
                    borderRadius: '50%',
                    background: touch.pressed ? 'rgba(255,255,255,0.5)' : 'rgba(255,255,255,0.35)',
                    border: '2px solid rgba(255,255,255,0.85)',
                    boxShadow: '0 2px 10px rgba(0,0,0,0.4)',
                    backdropFilter: 'blur(1px)',
                    transform: `scale(${touch.pressed ? 0.82 : 1})`,
                    transformOrigin: 'center',
                    transition: 'transform 0.13s ease, background 0.13s ease',
                }}
            />
        </Box>
    );
}

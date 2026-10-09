import { Box } from '#/styled-system/jsx/index.js';

const COLORS = ['#36e29b', '#7c6bff', '#e84bd6', '#facc15', '#0ea5e9', '#f97316'];

/** Deterministic pseudo-random so SSR and client render the same pieces. */
function rand(seed: number) {
    const x = Math.sin(seed * 99.13) * 10000;
    return x - Math.floor(x);
}

/**
 * Lightweight CSS confetti burst (no library). Pieces fall + spin from the top
 * with per-piece colour, position, delay, and duration. Used on result pages.
 */
export function Confetti({ count = 26 }: { count?: number }) {
    return (
        <Box position="absolute" inset="0" style={{ overflow: 'hidden', pointerEvents: 'none', zIndex: 5 }}>
            {Array.from({ length: count }).map((_, i) => {
                const left = rand(i + 1) * 100;
                const delay = rand(i + 2) * 0.6;
                const duration = 1.6 + rand(i + 3) * 1.1;
                const size = 6 + Math.round(rand(i + 4) * 6);
                const color = COLORS[i % COLORS.length];
                const round = rand(i + 5) > 0.5;
                return (
                    <Box
                        key={i}
                        position="absolute"
                        animation={`ff-confetti ${duration}s linear ${delay}s both`}
                        style={{
                            left: `${left}%`,
                            top: -14,
                            width: size,
                            height: round ? size : size * 0.5,
                            background: color,
                            borderRadius: round ? '50%' : 2,
                        }}
                    />
                );
            })}
        </Box>
    );
}

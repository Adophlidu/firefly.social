import { type CSSProperties, memo } from 'react';

interface Flake {
    /** Percent of the page width. */
    left: number;
    size: number;
    /** Seconds from top to bottom. Small flakes are far away, so they fall slower. */
    duration: number;
    delay: number;
    /** Pixels it drifts sideways. */
    sway: number;
    /** Drawn as a snowflake; the others are plain dots. */
    crystal?: boolean;
}

/** Fixed values, not random ones: the server and the browser must render the same snow. */
const FLAKES: readonly Flake[] = [
    { left: 1, size: 20, duration: 10, delay: 4.3, sway: 11, crystal: true },
    { left: 58, size: 7, duration: 16, delay: 10.9, sway: 26 },
    { left: 23, size: 3, duration: 23, delay: 5.6, sway: 23 },
    { left: 83, size: 5, duration: 24, delay: 16.6, sway: 10 },
    { left: 44, size: 20, duration: 10, delay: 2.2, sway: 25, crystal: true },
    { left: 7, size: 8, duration: 15, delay: 8.8, sway: 10 },
    { left: 74, size: 5, duration: 20, delay: 10.7, sway: 26 },
    { left: 35, size: 3, duration: 23, delay: 13.8, sway: 20 },
    { left: 94, size: 17, duration: 12, delay: 8.3, sway: 11, crystal: true },
    { left: 60, size: 8, duration: 14, delay: 5.4, sway: 23 },
    { left: 15, size: 5, duration: 22, delay: 2.2, sway: 14 },
    { left: 82, size: 5, duration: 22, delay: 1.0, sway: 23 },
    { left: 42, size: 16, duration: 11, delay: 10.9, sway: 12, crystal: true },
    { left: 0, size: 9, duration: 15, delay: 11.8, sway: 23 },
    { left: 66, size: 5, duration: 21, delay: 0.9, sway: 13 },
    { left: 29, size: 5, duration: 19, delay: 18.3, sway: 18 },
];

/** Snow falling behind the page content. */
export const Snow = memo(function Snow() {
    return (
        <div className="snowfall">
            {FLAKES.map((flake) => (
                <i
                    key={flake.left}
                    className="snow"
                    style={
                        {
                            left: `${flake.left}%`,
                            '--size': `${flake.size}px`,
                            '--fall': `${flake.duration}s`,
                            '--delay': `-${flake.delay}s`,
                            '--sway': `${flake.sway}px`,
                        } as CSSProperties
                    }
                >
                    {flake.crystal ? (
                        <svg
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                        >
                            {[0, 60, 120].map((angle) => (
                                <path
                                    key={angle}
                                    transform={`rotate(${angle} 12 12)`}
                                    d="M12 2v20M9 4.5l3 3 3-3M9 19.5l3-3 3 3"
                                />
                            ))}
                        </svg>
                    ) : (
                        <b />
                    )}
                </i>
            ))}
        </div>
    );
});

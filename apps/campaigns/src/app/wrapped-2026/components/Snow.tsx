import { memo } from 'react';

interface Flake {
    left: number;
    top: number;
    size: number;
    duration: number;
    delay: number;
}

interface Props {
    flakes: readonly Flake[];
}

export const Snow = memo(function Snow({ flakes }: Props) {
    return (
        <>
            {flakes.map((flake, index) => (
                <div
                    key={index}
                    className="snow"
                    style={{
                        left: flake.left,
                        top: flake.top,
                        fontSize: flake.size,
                        opacity: 0.85,
                        animationDuration: `${flake.duration}s`,
                        animationDelay: `-${flake.delay}s`,
                        animationDirection: 'alternate',
                    }}
                >
                    ❄
                </div>
            ))}
        </>
    );
});

interface SparklineProps {
    /** Values, oldest first. Empty renders a flat placeholder line. */
    values: number[];
    width?: number;
    height?: number;
    className?: string;
    /** Stroke + dot color; defaults to currentColor. */
    color?: string;
}

/**
 * Hand-rolled SVG sparkline (no chart lib in this app). Renders a centered
 * polyline — flat across the middle when there is nothing to plot yet.
 */
export function Sparkline({ values, width = 80, height = 24, className = '', color }: SparklineProps) {
    const stroke = color ?? 'currentColor';
    const pad = 2;
    const usableH = height - pad * 2;

    const min = Math.min(...values);
    const max = Math.max(...values);
    const span = max - min;

    const points = values.length
        ? values.map((value, index) => {
              const x = values.length === 1 ? width / 2 : pad + (index / (values.length - 1)) * (width - pad * 2);
              const y = span === 0 ? height / 2 : pad + usableH - ((value - min) / span) * usableH;
              return `${x.toFixed(2)},${y.toFixed(2)}`;
          })
        : [`${pad},${height / 2}`, `${width - pad},${height / 2}`];

    const last = points[points.length - 1].split(',');

    return (
        <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} className={className} aria-hidden>
            <polyline
                points={points.join(' ')}
                fill="none"
                stroke={stroke}
                strokeWidth={1.5}
                strokeLinecap="round"
                strokeLinejoin="round"
            />
            <circle cx={last[0]} cy={last[1]} r={1.8} fill={stroke} />
        </svg>
    );
}

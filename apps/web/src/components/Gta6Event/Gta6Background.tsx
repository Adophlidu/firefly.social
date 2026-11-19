import { cn } from '@dimensiondev/utils/cn';
import { type CSSProperties, memo } from 'react';

interface Spark {
    left: string;
    top: number;
    size: number;
    color: string;
    duration: number;
    delay: number;
    sway: number;
    opacity: number;
}

// Hand-placed so the layout is identical on the server and the client.
const SPARKS: Spark[] = [
    { left: '6%', top: 300, size: 3, color: '#ff2a85', duration: 9, delay: 0, sway: 24, opacity: 0.7 },
    { left: '14%', top: 520, size: 2, color: '#ffd23f', duration: 11, delay: 2.4, sway: -18, opacity: 0.6 },
    { left: '23%', top: 380, size: 2, color: '#00f0ff', duration: 8, delay: 4.1, sway: 14, opacity: 0.55 },
    { left: '31%', top: 600, size: 3, color: '#ff2a85', duration: 12, delay: 1.2, sway: -26, opacity: 0.5 },
    { left: '39%', top: 260, size: 2, color: '#ffd23f', duration: 10, delay: 5.6, sway: 20, opacity: 0.65 },
    { left: '47%', top: 470, size: 2, color: '#00f0ff', duration: 9, delay: 3.3, sway: -12, opacity: 0.5 },
    { left: '55%', top: 640, size: 3, color: '#ffd23f', duration: 13, delay: 0.8, sway: 28, opacity: 0.55 },
    { left: '63%', top: 330, size: 2, color: '#ff2a85', duration: 10, delay: 6.4, sway: -20, opacity: 0.6 },
    { left: '71%', top: 540, size: 2, color: '#00f0ff', duration: 8, delay: 2.9, sway: 16, opacity: 0.6 },
    { left: '79%', top: 410, size: 3, color: '#ff2a85', duration: 11, delay: 4.8, sway: -22, opacity: 0.5 },
    { left: '87%', top: 620, size: 2, color: '#ffd23f', duration: 9, delay: 1.7, sway: 18, opacity: 0.65 },
    { left: '94%', top: 290, size: 2, color: '#00f0ff', duration: 12, delay: 5.1, sway: -14, opacity: 0.55 },
];

/**
 * The page's top backdrop: the two ambient glow orbs from the design, drifting
 * slowly, plus a faint sunset glow and rising city-light sparks that exist only
 * as motion (hidden for reduced-motion users, so the static frame matches Figma).
 */
export const Gta6Background = memo(function Gta6Background({ className }: { className?: string }) {
    return (
        <div
            aria-hidden
            className={cn('pointer-events-none absolute inset-x-0 top-0 h-[820px] overflow-hidden', className)}
        >
            <div className="relative mx-auto h-full max-w-[1280px]">
                <div className="gta6-orb-a absolute left-[320px] top-[-128px] size-[384px] rounded-full bg-[rgba(255,42,133,0.2)] blur-[120px] max-md:left-[10%]" />
                <div className="gta6-orb-b absolute right-[-96px] top-[267px] size-[384px] rounded-full bg-[rgba(0,240,255,0.15)] blur-[140px]" />
                <div className="gta6-orb-sunset absolute left-[-80px] top-[240px] size-[320px] rounded-full bg-[rgba(255,210,63,0.09)] opacity-0 blur-[130px]" />
                {SPARKS.map((spark, index) => (
                    <span
                        key={index}
                        className="gta6-spark absolute rounded-full"
                        style={
                            {
                                left: spark.left,
                                top: spark.top,
                                width: spark.size,
                                height: spark.size,
                                backgroundColor: spark.color,
                                boxShadow: `0 0 ${spark.size * 3}px ${spark.color}`,
                                '--gta6-spark-duration': `${spark.duration}s`,
                                '--gta6-spark-delay': `${spark.delay}s`,
                                '--gta6-spark-sway': `${spark.sway}px`,
                                '--gta6-spark-opacity': spark.opacity,
                            } as CSSProperties
                        }
                    />
                ))}
            </div>
        </div>
    );
});

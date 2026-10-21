import { cn } from '@dimensiondev/utils/cn';

interface LolAvatarProps {
    url?: string | null;
    fallback: string;
    size?: number;
    className?: string;
    /** Square tile look (leaderboard/dashboard rows); default is the square tile. */
    square?: boolean;
    /** Fallback tile color override (leaderboard rank-tier tiles). */
    tileBackground?: string;
    /** Fallback letter color override (leaderboard rank-tier tiles). */
    letterColor?: string;
}

const TILE_COLORS = ['#303447', '#3a3f55', '#343049', '#2f3a4d', '#3d3550'];

function pickTileColor(seed: string): string {
    if (!seed) return TILE_COLORS[0];
    return TILE_COLORS[seed.charCodeAt(0) % TILE_COLORS.length];
}

/** Letter-tile avatar per the Figma rows; renders the image when a url exists. */
export function LolAvatar({
    url,
    fallback,
    size = 36,
    className = '',
    square = true,
    tileBackground,
    letterColor,
}: LolAvatarProps) {
    const radius = square ? 2 : 9999;
    const fontSize = Math.max(12, Math.round(size * 0.62));

    if (url) {
        return (
            // eslint-disable-next-line @next/next/no-img-element
            <img
                src={url}
                alt={fallback}
                width={size}
                height={size}
                className={cn('object-cover', className)}
                style={{ width: size, height: size, borderRadius: radius }}
            />
        );
    }

    return (
        <div
            className={cn('font-anton flex items-center justify-center select-none', className)}
            style={{
                width: size,
                height: size,
                borderRadius: radius,
                background: tileBackground ?? pickTileColor(fallback),
                color: letterColor,
                fontSize,
                letterSpacing: '1.1px',
            }}
        >
            <span className="pt-[6%]">{fallback}</span>
        </div>
    );
}

import { isValidHexColor, teamColorStyle } from '@dimensiondev/ui/teamColorStyle';
import { cn } from '@dimensiondev/utils/cn';
import { type HTMLAttributes, memo } from 'react';

export interface ColorInitialProps extends Omit<HTMLAttributes<HTMLSpanElement>, 'color' | 'children'> {
    /** Team / brand hex fill used when there is no logo. */
    color?: string;
    /** Accessible name; the first character becomes the visible initial. */
    label: string;
    /** Optional logo URL; when set, the initial is hidden. */
    logo?: string | null;
    /** Fallback fill when `color` is missing or not a hex. */
    fallbackColor?: string;
}

/**
 * Round or square team mark: a logo when available, otherwise an initial on the team colour
 * with readable text computed inside. Size and shape come from `className`.
 */
export const ColorInitial = memo(function ColorInitial({
    color,
    label,
    logo,
    fallbackColor = '#666666',
    className,
    style,
    ...rest
}: ColorInitialProps) {
    const trimmed = label.trim();
    const initial = (trimmed[0] || '?').toUpperCase();
    const fill = isValidHexColor(color) ? color.trim() : fallbackColor;
    const colorStyle = logo ? undefined : teamColorStyle(fill, fallbackColor);

    return (
        <span
            {...rest}
            className={cn('inline-flex shrink-0 items-center justify-center overflow-hidden', className)}
            style={colorStyle ? { ...colorStyle, ...style } : style}
        >
            {logo ? (
                // Logos come from third-party sports CDNs outside the Next image allowlist.
                // eslint-disable-next-line @next/next/no-img-element
                <img src={logo} alt={trimmed || ''} className="size-full object-contain" />
            ) : (
                <span aria-hidden="true">{initial}</span>
            )}
        </span>
    );
});

import { isValidHexColor, teamColorStyle, teamColorTintStyle } from '@dimensiondev/ui/teamColorStyle';
import { cn } from '@dimensiondev/utils/cn';
import { type ComponentType, type HTMLAttributes, memo } from 'react';

export interface ColorInitialImageProps {
    src: string;
    alt: string;
    className?: string;
}

export interface ColorInitialProps extends Omit<HTMLAttributes<HTMLSpanElement>, 'color' | 'children'> {
    /** Team / brand hex fill used when there is no logo. */
    color?: string;
    /** Used for the logo `alt` text and as the source of the visible initial. */
    label: string;
    /** Optional logo URL; when set, the initial is hidden. */
    logo?: string | null;
    /** Fallback fill when `color` is missing or not a hex. */
    fallbackColor?: string;
    /** How many characters of `label` to show when there is no logo. Default 1. */
    initialLength?: number;
    /** Logo scale relative to the box (0–1). Default 1 (fill). */
    logoScale?: number;
    /** When a logo is shown, tint the box with the team colour at low opacity. */
    tintLogoBackground?: boolean;
    /** Optional image element (e.g. Next Image with `fallback="square"`). */
    ImageComponent?: ComponentType<ColorInitialImageProps>;
    /** When true, uppercases the visible initial(s). Default false so raw characters show. */
    uppercase?: boolean;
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
    initialLength = 1,
    logoScale = 1,
    tintLogoBackground = false,
    ImageComponent,
    uppercase = false,
    className,
    style,
    ...rest
}: ColorInitialProps) {
    const trimmed = label.trim();
    const rawInitial = trimmed.slice(0, Math.max(1, initialLength)) || '?';
    const initial = uppercase ? rawInitial.toUpperCase() : rawInitial;
    const hasColor = isValidHexColor(color);
    const fill = hasColor ? color.trim() : fallbackColor;
    // With a logo + tint: team colour at ~8% opacity; missing colour uses the solid fallback (SportTeamDisplay).
    const colorStyle = logo
        ? tintLogoBackground
            ? hasColor
                ? teamColorTintStyle(color)
                : { backgroundColor: fallbackColor }
            : undefined
        : teamColorStyle(fill, fallbackColor);
    const logoClassName = logoScale < 1 ? 'object-contain' : 'size-full object-contain';
    const logoStyle = logoScale < 1 ? { width: `${logoScale * 100}%`, height: `${logoScale * 100}%` } : undefined;

    return (
        <span
            {...rest}
            className={cn('inline-flex shrink-0 items-center justify-center overflow-hidden', className)}
            style={colorStyle ? { ...colorStyle, ...style } : style}
        >
            {logo ? (
                ImageComponent ? (
                    logoScale < 1 ? (
                        <span className="flex size-full items-center justify-center">
                            <span className="relative block" style={logoStyle}>
                                <ImageComponent src={logo} alt={trimmed || ''} className="size-full object-contain" />
                            </span>
                        </span>
                    ) : (
                        <ImageComponent src={logo} alt={trimmed || ''} className={logoClassName} />
                    )
                ) : (
                    // Logos come from third-party sports CDNs outside the Next image allowlist.
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={logo} alt={trimmed || ''} className={logoClassName} style={logoStyle} />
                )
            ) : (
                <span aria-hidden="true">{initial}</span>
            )}
        </span>
    );
});

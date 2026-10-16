import type { ReactNode, SVGProps } from 'react';

export type IconVariant = 'outline' | 'filled';

// `ref` is left untyped so wrappers that forward a looser SVG element ref still type-check;
// React 19 passes it through the spread like any other prop.
export interface IconProps extends Omit<SVGProps<SVGSVGElement>, 'children' | 'ref'> {
    /** `filled` is the selected / active state of the same glyph. */
    variant?: IconVariant;
    /** Accessible name. Without it the icon is decorative and hidden from assistive tech. */
    title?: string;
}

export type IconComponent = ((props: IconProps) => ReactNode) & { displayName: string };

// Glyphs are drawn on a 24 grid; the box defaults to 1em so a `size-*` class or
// width/height props set the rendered size, and the stroke scales with it.
export function createIcon(displayName: string, outline: ReactNode, filled: ReactNode = outline): IconComponent {
    function Icon({ variant = 'outline', title, ...props }: IconProps) {
        return (
            <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                width="1em"
                height="1em"
                fill="none"
                focusable="false"
                role={title ? 'img' : undefined}
                aria-hidden={title ? undefined : true}
                {...props}
            >
                {title ? <title>{title}</title> : null}
                {variant === 'filled' ? filled : outline}
            </svg>
        );
    }
    Icon.displayName = displayName;
    return Icon;
}

/**
 * Inline SVG icon set for the phone preview. All icons inherit `currentColor`
 * and a shared 24×24 viewBox so they size via `width`/`height` props. No
 * external icon dependency (see docs/PLAN.md design guidelines).
 *
 * Paths are traced from the Firefly icon library (Figma: Firefly Foundations,
 * "Firefly icon guidelines" board), outline style at the 24px size.
 */
import type { SVGProps } from 'react';

type IconProps = SVGProps<SVGSVGElement> & { size?: number };

function Svg({ size = 20, children, ...rest }: IconProps & { children: React.ReactNode }) {
    return (
        <svg
            width={size}
            height={size}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.8}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden
            {...rest}
        >
            {children}
        </svg>
    );
}

export const SearchIcon = (p: IconProps) => (
    <Svg {...p}>
        <path d="M17.52 17.52 20 20M18 11C18 14.87 14.87 18 11 18 7.13 18 4 14.87 4 11 4 7.13 7.13 4 11 4 14.87 4 18 7.13 18 11Z" />
    </Svg>
);

export const GiftIcon = (p: IconProps) => (
    <Svg {...p}>
        <path d="M5.5 20.38 19.38 20.38 19.38 8.88 4.62 8.88 4.62 19.5M12 11.25 12 18M12 8.88 9.38 8.88C7.93 8.88 6.75 7.7 6.75 6.25 6.75 4.8 7.93 3.62 9.38 3.62 10.82 3.62 12 4.8 12 6.25M12 8.88 12 6.25M12 8.88 14.62 8.88C16.07 8.88 17.25 7.7 17.25 6.25 17.25 4.8 16.07 3.62 14.62 3.62 13.18 3.62 12 4.8 12 6.25" />
    </Svg>
);

export const FilterIcon = (p: IconProps) => (
    <Svg {...p}>
        <path d="M3 7 21 7M5.87 12 18.12 12M9.37 17 14.62 17" />
    </Svg>
);

export const MenuIcon = (p: IconProps) => (
    <Svg {...p} fill="currentColor" stroke="none">
        <path d="M5.38 13.38 2.62 13.38 2.62 10.62 5.38 10.62Z M13.38 13.38 10.62 13.38 10.62 10.62 13.38 10.62Z M21.38 13.38 18.62 13.38 18.62 10.62 21.38 10.62Z" />
    </Svg>
);

export const HeartIcon = (p: IconProps) => (
    <Svg {...p}>
        <path d="M19.57 5.48C17.67 3.58 14.59 3.58 12.68 5.48L11.99 6.17 11.3 5.48C9.4 3.58 6.34 3.58 4.42 5.48 2.52 7.39 2.52 10.46 4.42 12.37L11.99 19.95 19.57 12.37C21.47 10.47 21.47 7.39 19.57 5.49Z" />
    </Svg>
);

export const BookmarkIcon = (p: IconProps) => (
    <Svg {...p}>
        <path d="M5.88 4.12 5.88 20.75 12 15.5 18.12 20.75 18.12 3.25 6.75 3.25" />
    </Svg>
);

export const CheckIcon = (p: IconProps) => (
    <Svg strokeWidth={2.4} {...p}>
        <path d="M3.51 12 9.17 17.66 20.49 6.34" />
    </Svg>
);

export const ChevronRightIcon = (p: IconProps) => (
    <Svg {...p}>
        <path d="M8.5 5 15.5 12 8.5 19" />
    </Svg>
);

export const ChevronLeftIcon = (p: IconProps) => (
    <Svg strokeWidth={2} {...p}>
        <path d="M15.5 5 8.5 12 15.5 19" />
    </Svg>
);

export const SwapIcon = (p: IconProps) => (
    <Svg {...p}>
        <path d="M20 7.99 4 7.99M16.46 11.53 20 7.99 16.46 4.46M20 15.99 4 15.99M7.53 19.53 4 15.99 7.53 12.46" />
    </Svg>
);

export const BoltIcon = (p: IconProps) => (
    <svg width={p.size ?? 18} height={p.size ?? 18} viewBox="0 0 24 24" fill="currentColor" aria-hidden {...p}>
        <path d="M13 2 4 14h6l-1 8 9-12h-6z" />
    </svg>
);

export const ReplyIcon = (p: IconProps) => (
    <Svg {...p}>
        <path d="M7.14 10.51 8.89 10.51M11.14 10.51 12.89 10.51M15.14 10.51 16.89 10.51M3 4.37 21 4.37 21 16.62 15 16.62 12 19.62 9 16.62 3 16.62Z" />
    </Svg>
);

export const RepostIcon = (p: IconProps) => (
    <Svg {...p}>
        <path d="M5.77 13.38 5.77 5.99M2.23 9.84 5.77 13.38 9.3 9.84M6.65 5.12 19.77 5.12M18.23 10.62 18.23 18.01M21.77 14.16 18.23 10.62 14.7 14.16M17.35 18.88 4.23 18.88" />
    </Svg>
);

export const ShareIcon = (p: IconProps) => (
    <Svg {...p}>
        <path d="M19.25 20.57 4.75 20.57M20.12 11.35 20.12 19.71M3.88 19.71 3.88 11.35M7.05 8.38 12 3.43 16.95 8.38M12 3.43 12 17.35" />
    </Svg>
);

/** Status-bar cellular signal bars. */
export const SignalIcon = (p: IconProps) => (
    <svg width={p.size ?? 17} height={(p.size ?? 17) * 0.7} viewBox="0 0 17 12" fill="currentColor" aria-hidden {...p}>
        <rect x="0" y="8" width="3" height="4" rx="1" />
        <rect x="4.5" y="5.5" width="3" height="6.5" rx="1" />
        <rect x="9" y="3" width="3" height="9" rx="1" />
        <rect x="13.5" y="0" width="3" height="12" rx="1" />
    </svg>
);

export const WifiIcon = (p: IconProps) => (
    <svg width={p.size ?? 17} height={(p.size ?? 17) * 0.74} viewBox="0 0 17 13" fill="currentColor" aria-hidden {...p}>
        <path d="M8.5 2.2c2.7 0 5.2 1 7 2.8l-1.5 1.6a7.8 7.8 0 0 0-11 0L1.5 5C3.3 3.2 5.8 2.2 8.5 2.2Z" />
        <path d="M8.5 6.2c1.6 0 3.1.6 4.2 1.7l-1.6 1.6a3.7 3.7 0 0 0-5.2 0L4.3 7.9A6 6 0 0 1 8.5 6.2Z" />
        <circle cx="8.5" cy="11" r="1.5" />
    </svg>
);

export const BatteryIcon = (p: IconProps) => (
    <svg width={p.size ?? 26} height={(p.size ?? 26) * 0.5} viewBox="0 0 26 13" fill="none" aria-hidden {...p}>
        <rect x="0.5" y="0.5" width="22" height="12" rx="3" stroke="currentColor" strokeOpacity="0.5" />
        <rect x="2" y="2" width="17" height="9" rx="1.5" fill="currentColor" />
        <rect x="24" y="4" width="2" height="5" rx="1" fill="currentColor" fillOpacity="0.5" />
    </svg>
);

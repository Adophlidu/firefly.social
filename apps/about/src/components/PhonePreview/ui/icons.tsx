/**
 * Phone status-bar glyphs for the preview (signal, wifi, battery). They draw the device chrome,
 * not the app, so they are not part of @dimensiondev/icons; app icons come from that package.
 */
import type { SVGProps } from 'react';

type IconProps = SVGProps<SVGSVGElement> & { size?: number };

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

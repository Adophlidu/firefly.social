import '#/SidebarMenuIcon.css';

import { classNames } from '@dimensiondev/utils/classNames';
import { safeUnreachable } from '@dimensiondev/utils/unreachable';
import { memo } from 'react';

export type SidebarMenuIconName =
    | 'home'
    | 'explore'
    | 'perpetuals'
    | 'predictions'
    | 'messages'
    | 'notifications'
    | 'bookmarks'
    | 'chat'
    | 'profile'
    | 'settings';

interface SidebarMenuIconProps {
    name: SidebarMenuIconName;
    /** Rendered box in CSS px. */
    size?: number;
    className?: string;
}

const STROKE = {
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.75,
} as const;

/**
 * The outline sidebar glyphs from @dimensiondev/icons (same 24-grid paths), with the parts that
 * move on hover split into named groups. `BaseMenuItem` marks its link with `data-icon-playing`
 * while the row's one-shot hover animation runs; the motion itself lives in SidebarMenuIcon.css.
 * The selected state renders the icon's `filled` variant instead (see MenuIcon in apps/web).
 */
export const SidebarMenuIcon = memo(function SidebarMenuIcon({ name, size = 20, className }: SidebarMenuIconProps) {
    const svgProps = {
        width: size,
        height: size,
        viewBox: '0 0 24 24',
        className: classNames('sidebar-menu-icon', `smi-${name}`, className),
        ...STROKE,
    };
    switch (name) {
        case 'home':
            return (
                <svg {...svgProps}>
                    <g className="smi-house">
                        <path d="M3.6875 19.2735V8.64874L12 2.64874L20.3125 8.64874V20.1487H4.55859" />
                    </g>
                    <g className="smi-door">
                        <path d="M12 12.5V16" />
                    </g>
                </svg>
            );
        case 'explore':
            return (
                <svg {...svgProps}>
                    <path d="M21 12C21 16.9706 16.9706 21 12 21C7.02944 21 3 16.9706 3 12C3 7.02944 7.02944 3 12 3C16.9706 3 21 7.02944 21 12Z" />
                    <g className="smi-lens">
                        <path d="M12.6187 11.3813L11.3813 12.6187M15.9142 8.0858L14.5 14.5L8.08579 15.9142L9.5 9.50001L15.9142 8.0858Z" />
                    </g>
                </svg>
            );
        case 'perpetuals': {
            const d =
                'M11.9999 12L9.17144 14.8284C7.60935 16.3905 5.07669 16.3905 3.51459 14.8284C1.95249 13.2663 1.95249 10.7337 3.51459 9.17157C5.07669 7.60948 7.60935 7.60948 9.17144 9.17157L10.5857 10.5858M11.9999 12L14.8283 9.17157C16.3904 7.60948 18.9231 7.60948 20.4852 9.17157C22.0473 10.7337 22.0473 13.2663 20.4852 14.8284C18.9231 16.3905 16.3904 16.3905 14.8283 14.8284L11.9999 12Z';
            return (
                <svg {...svgProps}>
                    <path className="smi-loop" d={d} />
                    {/* Same path, normalized to length 1 so the dash offset runs one full lap. */}
                    <path className="smi-runner" d={d} pathLength={1} />
                </svg>
            );
        }
        case 'predictions':
            return (
                <svg {...svgProps}>
                    <g className="smi-ball">
                        <path d="M21 12C21 16.9706 16.9706 21 12 21C7.02944 21 3 16.9706 3 12C3 7.02944 7.02944 3 12 3C16.9706 3 21 7.02944 21 12Z" />
                    </g>
                    <g className="smi-star">
                        <path d="M12 7.625V11.125M12 12.875V16.375M12.875 12H14.625M9.375 12H11.125" />
                    </g>
                </svg>
            );
        case 'messages':
            return (
                <svg {...svgProps}>
                    <path d="M2.875 4.875H21.125V19.125H2.875V4.875Z" />
                    <g className="smi-flap">
                        <path d="M7.3839 8.62169L11.3839 12.6217M16.6161 8.62169L12.6161 12.6217" />
                    </g>
                </svg>
            );
        case 'notifications':
            return (
                <svg {...svgProps}>
                    <g className="smi-bell">
                        <path d="M19 17.5L17.2911 7.92992C16.8333 5.36655 14.6039 3.5 12 3.5C9.39608 3.5 7.16669 5.36655 6.70894 7.92992L5 17.5H19Z" />
                    </g>
                    <g className="smi-clapper">
                        <path d="M10.25 20.5H13.75" />
                    </g>
                </svg>
            );
        case 'bookmarks':
            return (
                <svg {...svgProps}>
                    <path d="M5.875 3.87281V20.5L12 15.25L18.125 20.5V3H6.7515" />
                </svg>
            );
        case 'chat':
            return (
                <svg {...svgProps}>
                    <g className="smi-bubble">
                        <path d="M12 21C10.32 21 8.75 20.54 7.4 19.74L3.26 20.86L4.37 16.78C3.5 15.4 3 13.76 3 12A9 9 0 1 1 12 21Z" />
                        <path
                            fill="currentColor"
                            stroke="none"
                            d="M7.375 11.125H9.125V12.875H7.375ZM11.125 11.125H12.875V12.875H11.125ZM14.875 11.125H16.625V12.875H14.875Z"
                        />
                    </g>
                </svg>
            );
        case 'profile':
            return (
                <svg {...svgProps}>
                    <path d="M4.75098 21.0615C4.75098 17.058 7.99649 13.8124 12 13.8124C16.0036 13.8124 19.2491 17.058 19.2491 21.0615" />
                    <g className="smi-head">
                        <path d="M16 3.79965V6.93854C16 9.14768 14.2092 10.9385 12 10.9385C9.79089 10.9385 8.00003 9.14768 8.00003 6.93854C8.00003 4.7294 9.79089 2.93854 12 2.93854H15.129" />
                    </g>
                </svg>
            );
        case 'settings':
            return (
                <svg {...svgProps}>
                    <g className="smi-nut">
                        <path d="M11.9999 2.875L19.9024 7.4375V16.5625L11.9999 21.125L4.09741 16.5625V7.4375L11.9999 2.875Z" />
                    </g>
                    <path d="M15.2499 9.61434V11.9999C15.2499 13.7948 13.7948 15.2499 11.9999 15.2499C10.205 15.2499 8.74988 13.7948 8.74988 11.9999C8.74988 10.205 10.205 8.74989 11.9999 8.74989H14.3734" />
                </svg>
            );
        default:
            safeUnreachable(name);
            return null;
    }
});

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
    /** Rendered box in CSS px; every glyph is drawn to the icon set's 20px grid. */
    size?: number;
    className?: string;
}

const STROKE = {
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.5,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
} as const;

/**
 * The outline sidebar glyphs, redrawn from `@dimensiondev/assets/<name>.svg` with the parts that
 * move on hover split into named groups. `BaseMenuItem` marks its link with `data-icon-playing`
 * while the row's one-shot hover animation runs; the motion itself lives in SidebarMenuIcon.css,
 * where every glyph has its own keyframes but shares one duration and easing. The solid "selected"
 * variants stay on the shared assets, so only the resting outline is duplicated here.
 */
export const SidebarMenuIcon = memo(function SidebarMenuIcon({ name, size = 20, className }: SidebarMenuIconProps) {
    const svgClassName = classNames('sidebar-menu-icon', `smi-${name}`, className);
    switch (name) {
        case 'home':
            return (
                <svg width={size} height={size} viewBox="0 0 20 20" className={svgClassName} {...STROKE}>
                    <g className="smi-house">
                        <path d="M3.48578 6.45914L3.48631 6.45873L7.97745 2.95914C7.97753 2.95908 7.97762 2.95901 7.9777 2.95895C8.39045 2.63802 8.97637 2.44722 9.60228 2.43255C10.2282 2.41787 10.824 2.58098 11.2533 2.88136C11.2534 2.88143 11.2535 2.88149 11.2536 2.88155L16.4033 6.4897L16.4048 6.49076C16.6924 6.69122 16.9956 7.05202 17.2282 7.49752C17.4607 7.94297 17.5837 8.3985 17.5837 8.75046V14.8171C17.5837 16.3291 16.3433 17.5755 14.8253 17.5755H5.17533C3.65852 17.5755 2.41699 16.3302 2.41699 14.8088V8.63379C2.41699 8.30843 2.52717 7.87662 2.73823 7.44645C2.94914 7.01658 3.22451 6.66236 3.48578 6.45914Z" />
                    </g>
                    <g className="smi-door">
                        <path d="M10 14.9912V12.4912" />
                    </g>
                </svg>
            );
        case 'explore':
            return (
                <svg width={size} height={size} viewBox="0 0 20 20" fill="none" className={svgClassName}>
                    <g
                        className="smi-lens"
                        fill="currentColor"
                        fillRule="evenodd"
                        clipRule="evenodd"
                        stroke="currentColor"
                        strokeWidth={0.5}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                    >
                        <path d="M9.806 2.98a6.824 6.824 0 1 0 0 13.648 6.824 6.824 0 0 0 0-13.648ZM1.65 9.804a8.157 8.157 0 1 1 16.314 0 8.157 8.157 0 0 1-16.314 0Z" />
                        <path d="M14.544 14.932a.667.667 0 0 1 .943-.001l2.936 2.929a.667.667 0 0 1-.941.944l-2.937-2.929a.667.667 0 0 1-.001-.943Z" />
                    </g>
                </svg>
            );
        case 'perpetuals': {
            const d =
                'M9.75004 4.47794L7.11399 1.84189C5.65814 0.386037 3.29774 0.386037 1.84189 1.84189C0.386037 3.29774 0.386037 5.65814 1.84189 7.11399C3.29774 8.56984 5.65814 8.56984 7.11399 7.11399L9.75004 4.47794ZM9.75004 4.47794L12.386 7.11399C13.8419 8.56984 16.2023 8.56984 17.6581 7.11399C19.114 5.65814 19.114 3.29774 17.6581 1.84189C16.2023 0.386037 13.8419 0.386037 12.386 1.84189L9.75004 4.47794Z';
            const scale = size / 20;
            return (
                <svg
                    width={19.5 * scale}
                    height={8.95588 * scale}
                    viewBox="0 0 19.5 8.95588"
                    overflow="visible"
                    className={svgClassName}
                    {...STROKE}
                >
                    <path className="smi-loop" d={d} />
                    {/* Same path, normalized to length 1 so the dash offset runs one full lap. */}
                    <path className="smi-runner" d={d} pathLength={1} />
                </svg>
            );
        }
        case 'predictions':
            return (
                <svg width={size} height={size} viewBox="0 0 20 20" className={svgClassName} {...STROKE}>
                    <path
                        strokeLinecap="butt"
                        d="M5.52566 13.1085L3.734 16.2085C3.25066 17.0418 3.85066 18.0835 4.81733 18.0835H15.184C16.1423 18.0835 16.7507 17.0418 16.2673 16.2085L14.4757 13.1085"
                    />
                    <g className="smi-ball">
                        <path
                            strokeLinecap="butt"
                            d="M16.6673 8.22526C16.6673 11.9072 13.6825 14.8919 10.0007 14.8919C6.31875 14.8919 3.33398 11.9072 3.33398 8.22526C3.33398 4.54336 6.31875 1.55859 10.0007 1.55859C13.6825 1.55859 16.6673 4.54336 16.6673 8.22526Z"
                        />
                    </g>
                    <g className="smi-star">
                        <path
                            fill="currentColor"
                            stroke="none"
                            d="M9.86571 5.21148C9.90137 5.06883 10.1064 5.06883 10.1421 5.21148C10.3204 5.87125 10.6414 6.93224 10.9713 7.26212C11.3012 7.59201 12.3621 7.91298 13.0219 8.0913C13.1646 8.12696 13.1646 8.33202 13.0219 8.36769C12.3621 8.546 11.3012 8.86697 10.9713 9.19686C10.6414 9.52675 10.3204 10.5877 10.1421 11.2475C10.1064 11.3902 9.90137 11.3902 9.86571 11.2475C9.68739 10.5877 9.36642 9.52675 9.03654 9.19686C8.70665 8.86697 7.64567 8.546 6.9859 8.36769C6.84324 8.33202 6.84324 8.12696 6.9859 8.0913C7.64567 7.91298 8.70665 7.59201 9.03654 7.26212C9.36642 6.93224 9.68739 5.87125 9.86571 5.21148Z"
                        />
                    </g>
                </svg>
            );
        case 'messages':
            return (
                <svg
                    width={size}
                    height={size}
                    viewBox="0 0 24 24"
                    className={svgClassName}
                    {...STROKE}
                    strokeMiterlimit={10}
                >
                    <path d="M17.98 10.79v4c0 .26-.01.51-.04.75-.23 2.7-1.82 4.04-4.75 4.04h-.4a.8.8 0 0 0-.64.32l-1.2 1.6c-.53.71-1.39.71-1.92 0l-1.2-1.6a.92.92 0 0 0-.64-.32h-.4C3.6 19.58 2 18.79 2 14.79v-4c0-2.93 1.35-4.52 4.04-4.75.24-.03.49-.04.75-.04h6.4c3.19 0 4.79 1.6 4.79 4.79Z" />
                    <path d="M21.98 6.79v4c0 2.94-1.35 4.52-4.04 4.75.03-.24.04-.49.04-.75v-4c0-3.19-1.6-4.79-4.79-4.79h-6.4c-.26 0-.51.01-.75.04C6.27 3.35 7.86 2 10.79 2h6.4c3.19 0 4.79 1.6 4.79 4.79Z" />
                    <g className="smi-dot" strokeWidth={2}>
                        <path d="M6.5 13.25h0" />
                    </g>
                    <g className="smi-dot" strokeWidth={2}>
                        <path d="M10 13.25h0" />
                    </g>
                    <g className="smi-dot" strokeWidth={2}>
                        <path d="M13.5 13.25h0" />
                    </g>
                </svg>
            );
        case 'notifications':
            return (
                <svg
                    width={size}
                    height={size}
                    viewBox="0 0 20 20"
                    className={svgClassName}
                    {...STROKE}
                    strokeMiterlimit={10}
                >
                    <g className="smi-bell">
                        <path
                            strokeLinejoin="miter"
                            d="M10.02 2.42a5 5 0 0 0-5 5v2.41c0 .51-.22 1.29-.48 1.72l-.96 1.6c-.59.97-.18 2.07.9 2.43 3.6 1.2 7.47 1.2 11.06 0 1.01-.33 1.45-1.52.9-2.44l-.96-1.59a4.1 4.1 0 0 1-.46-1.72v-2.4c0-2.76-2.25-5-5-5Z"
                        />
                        <path d="M11.56 2.67a5.63 5.63 0 0 0-3.08 0 1.65 1.65 0 0 1 3.08 0Z" />
                    </g>
                    <g className="smi-clapper">
                        <path
                            strokeLinecap="butt"
                            strokeLinejoin="miter"
                            d="M12.52 15.88a2.5 2.5 0 0 1-4.27 1.77 2.5 2.5 0 0 1-.73-1.77"
                        />
                    </g>
                </svg>
            );
        case 'bookmarks':
            return (
                <svg width={size} height={size} viewBox="0 0 20 20" className={svgClassName} {...STROKE}>
                    <path d="M14.7678 16.7091L14.7678 16.7091L14.7619 16.7123C14.7222 16.7338 14.6042 16.7729 14.3599 16.7327C14.1202 16.6932 13.8111 16.5846 13.4521 16.3857L13.4514 16.3853L11.6416 15.3848C11.1515 15.1104 10.5543 14.9953 10.0003 14.9953C9.44637 14.9953 8.84911 15.1104 8.35908 15.3848L6.54924 16.3853L6.54853 16.3857C6.19281 16.5828 5.88456 16.6889 5.64406 16.7274C5.40586 16.7655 5.2794 16.7313 5.22908 16.707C5.14143 16.6568 4.91699 16.4095 4.91699 15.7105V3.7678C4.91699 3.53967 5.14168 3.25 5.53954 3.25H14.4611C14.859 3.25 15.0837 3.53967 15.0837 3.7678V15.7105C15.0837 16.4198 14.8525 16.664 14.7678 16.7091Z" />
                </svg>
            );
        case 'chat':
            // Heroicons 24/outline `chat-bubble-oval-left`, the pair of the solid icon the row uses when selected.
            return (
                <svg width={size} height={size} viewBox="0 0 24 24" className={svgClassName} {...STROKE}>
                    <g className="smi-bubble">
                        <path d="M12 20.25c4.97 0 9-3.694 9-8.25s-4.03-8.25-9-8.25S3 7.444 3 12c0 2.104.859 4.023 2.273 5.48.432.447.74 1.04.586 1.641a4.483 4.483 0 0 1-.923 1.785A5.969 5.969 0 0 0 6 21c1.282 0 2.47-.402 3.445-1.087.81.22 1.668.337 2.555.337Z" />
                    </g>
                </svg>
            );
        case 'profile':
            return (
                <svg width={size} height={size} viewBox="0 0 20 20" className={svgClassName} {...STROKE}>
                    <path d="M15.12 18.02a9.3 9.3 0 0 1-2.62.31h-5a9.3 9.3 0 0 1-2.62-.31c.19-2.17 2.41-3.88 5.12-3.88 2.7 0 4.93 1.71 5.12 3.88Z" />
                    <path d="M12.5 1.67h-5c-4.17 0-5.83 1.66-5.83 5.83v5c0 3.15.95 4.88 3.21 5.52.19-2.17 2.41-3.88 5.12-3.88 2.7 0 4.93 1.71 5.12 3.88 2.26-.64 3.21-2.37 3.21-5.52v-5c0-4.17-1.66-5.83-5.83-5.83Z" />
                    <g className="smi-head">
                        <path d="M12.98 8.82a2.99 2.99 0 1 1-5.97 0 2.99 2.99 0 0 1 5.97 0Z" />
                    </g>
                </svg>
            );
        case 'settings':
            return (
                <svg width={size} height={size} viewBox="0 0 20 20" className={svgClassName} {...STROKE}>
                    <g className="smi-nut">
                        <path d="M2.5 7.6v4.8c0 1.77 0 1.77 1.67 2.9l4.58 2.64c.7.4 1.82.4 2.5 0l4.58-2.65c1.67-1.12 1.67-1.12 1.67-2.88V7.59c0-1.76 0-1.76-1.67-2.88l-4.58-2.65c-.68-.4-1.8-.4-2.5 0L4.17 4.7C2.5 5.83 2.5 5.83 2.5 7.59Z" />
                    </g>
                    <path d="M10 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z" />
                </svg>
            );
        default:
            safeUnreachable(name);
            return null;
    }
});

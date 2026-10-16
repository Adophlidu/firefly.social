import '#/components/FireflyWallet/QuickActionIcon.css';

import { classNames } from '@dimensiondev/utils/classNames';
import { memo } from 'react';

export type QuickActionName = 'deposit' | 'transfer' | 'send' | 'swap';

interface QuickActionIconProps {
    name: QuickActionName;
    /** Rendered box in CSS px; each glyph is drawn to its asset's own grid. */
    size?: number;
}

const STROKE = {
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.75,
} as const;

/**
 * The quick-action glyphs, redrawn from the wallet's svg assets with the parts that move on hover
 * split into named groups. `QuickActionButton` marks its button with `data-icon-playing` while the
 * one-shot hover animation runs; the motion itself lives in QuickActionIcon.css, where every glyph
 * has its own keyframes but shares one duration and easing.
 */
export const QuickActionIcon = memo(function QuickActionIcon({ name, size = 24 }: QuickActionIconProps) {
    const className = classNames('quick-action-icon', `qai-${name}`);
    switch (name) {
        case 'deposit':
            return (
                <svg width={size} height={size} viewBox="0 0 24 24" className={className} {...STROKE}>
                    <g className="qai-in">
                        <path d="M15.5355 5.49575L12 9.03129L8.46447 5.49575M12 9.03129V2.03129" />
                    </g>
                    <g className="qai-tray">
                        <path d="M4.375 11.8749H19.625V20.9999H4.375V11.8749Z" />
                        <path
                            fill="currentColor"
                            stroke="none"
                            d="M14.0001 16.4375C14.0001 17.5421 13.1047 18.4375 12.0001 18.4375C10.8955 18.4375 10.0001 17.5421 10.0001 16.4375C10.0001 15.3329 10.8955 14.4375 12.0001 14.4375C13.1047 14.4375 14.0001 15.3329 14.0001 16.4375Z"
                        />
                        <path fill="currentColor" stroke="none" d="M16.9951 11.875H19.6251V14.505H16.9951V11.875Z" />
                        <path fill="currentColor" stroke="none" d="M17.0001 18.375H19.6251V21H17.0001V18.375Z" />
                        <path fill="currentColor" stroke="none" d="M4.37518 11.875H7.00518V14.505H4.37518V11.875Z" />
                        <path fill="currentColor" stroke="none" d="M4.375 18.37H7.005V21H4.375V18.37Z" />
                    </g>
                </svg>
            );
        case 'transfer':
            return (
                <svg
                    width={size}
                    height={size}
                    viewBox="0 0 14 14"
                    className={className}
                    {...STROKE}
                    strokeWidth={1.16667}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeMiterlimit={10}
                >
                    <g className="qai-left">
                        <path d="M11.9583 5.25583H2.04167" />
                        <path d="M2.04167 5.25583L4.96417 2.3275" />
                    </g>
                    <g className="qai-right">
                        <path d="M2.04167 8.74417H11.9583" />
                        <path d="M11.9583 8.74417L9.03583 11.6725" />
                    </g>
                </svg>
            );
        case 'send':
            return (
                <svg width={size} height={size} viewBox="0 0 24 24" className={className} {...STROKE}>
                    <g className="qai-corner">
                        <path d="M18.4302 16.0703V5.57031H7.93019" />
                    </g>
                    <g className="qai-tail">
                        <path d="M18.4302 5.57031L5.57031 18.4302" />
                    </g>
                </svg>
            );
        case 'swap':
            return (
                <svg width={size} height={size} viewBox="0 0 24 24" className={className} {...STROKE}>
                    <path d="M6.64961 5.125H19.768M17.3508 18.875H4.23241" />
                    <g className="qai-down">
                        <path d="M5.76796 13.3752V5.99097M2.23242 9.83968L5.76796 13.3752L9.30349 9.83968" />
                    </g>
                    <g className="qai-up">
                        <path d="M18.2324 10.6248V18.009M21.7679 14.1603L18.2324 10.6248L14.6969 14.1603" />
                    </g>
                </svg>
            );
    }
});

import type { ComponentType } from 'react';

import type { BottomTab } from '#/fixtures/phonePreview/shared.js';

/**
 * Bottom tab icons. Home/Search/Wallet/Notifications are traced from the
 * Firefly icon library (Figma: Firefly Foundations, "Firefly icon
 * guidelines" board) — outline for inactive, filled for active. Predictions
 * uses Firefly's own two-coin "trade" mark instead of a library icon.
 */
type TabIconProps = { size?: number };

/**
 * Home's traced glyph fills its 24×24 cell noticeably more than the other
 * tab icons (it's a solid shape, not a thin outline), so it's scaled down
 * about the viewBox center to match their apparent size.
 */
const HOME_SCALE = 'translate(12,12) scale(0.9) translate(-12,-12)';
/** Notifications' bell is visually taller than the other icons; scaled down to match. */
const NOTIFICATIONS_SCALE = 'translate(12,12) scale(0.94) translate(-12,-12)';
/** Wallet's card is visually wider than the other icons; scaled down to match. */
const WALLET_SCALE = 'translate(12,12) scale(0.96) translate(-12,-12)';

function HomeActive({ size = 24 }: TabIconProps) {
    return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="#ffffff" aria-hidden>
            <path
                transform={HOME_SCALE}
                fillRule="evenodd"
                clipRule="evenodd"
                d="M21.19 8.9 21.19 21.73 4.56 21.73 4.56 19.98 2.81 19.98 2.81 8.9 12 2.27Z M11.12 16.7 12.87 16.7 12.87 13.2 11.12 13.2Z"
            />
        </svg>
    );
}

function HomeInactive({ size = 24 }: TabIconProps) {
    return (
        <svg
            width={size}
            height={size}
            viewBox="0 0 24 24"
            fill="none"
            stroke="#9ea1b0"
            strokeWidth={1.6}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden
        >
            <path
                transform={HOME_SCALE}
                d="M12 13.1 12 16.6M3.69 19.88 3.69 9.25 12 3.25 20.31 9.25 20.31 20.75 4.56 20.75"
            />
        </svg>
    );
}

function NotificationsActive({ size = 24 }: TabIconProps) {
    return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="#ffffff" aria-hidden>
            <path
                transform={NOTIFICATIONS_SCALE}
                fillRule="evenodd"
                clipRule="evenodd"
                d="M13.75 19.62 13.75 21.38 10.25 21.38 10.25 19.62Z M12 2.62C15.03 2.62 17.62 4.8 18.15 7.78L20.05 18.38 3.96 18.38 5.86 7.78C6.39 4.8 8.98 2.62 12.01 2.62Z"
            />
        </svg>
    );
}

function NotificationsInactive({ size = 24 }: TabIconProps) {
    return (
        <svg
            width={size}
            height={size}
            viewBox="0 0 24 24"
            fill="none"
            stroke="#9ea1b0"
            strokeWidth={1.6}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden
        >
            <path
                transform={NOTIFICATIONS_SCALE}
                d="M10.25 20.5 13.75 20.5M19 17.5 17.29 7.93C16.83 5.37 14.6 3.5 12 3.5 9.4 3.5 7.17 5.37 6.71 7.93L5 17.5Z"
            />
        </svg>
    );
}

/**
 * Two-coin "trade" mark, traced directly from the source icon (trade.svg).
 * The back coin's arc already stops where the front coin covers it, so the
 * front coin reads as sitting on top without needing a mask/clip.
 */
const TRADE_D =
    'M14.436 14.385C14.821 14.46 15.218 14.5 15.625 14.5 19.008 14.5 21.75 11.758 21.75 8.375 21.75 4.992 19.008 2.25 15.625 2.25 12.242 2.25 9.5 4.992 9.5 8.375 9.5 8.763 9.536 9.142 9.605 9.509M8.375 13.053 8.375 14.768M8.375 16.482 8.375 18.196M10.946 15.625 9.232 15.625M7.518 15.625 5.803 15.625M14.5 15.625C14.5 19.008 11.758 21.75 8.375 21.75 4.992 21.75 2.25 19.008 2.25 15.625 2.25 12.242 4.992 9.5 8.375 9.5 11.758 9.5 14.5 12.242 14.5 15.625';
/** Traced at a larger native fill than the other tab icons; scaled down to match. */
const TRADE_SCALE = 'translate(12,12) scale(0.83) translate(-12,-12)';

function PredictionsActive({ size = 24 }: TabIconProps) {
    return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden>
            <path transform={TRADE_SCALE} d={TRADE_D} stroke="#ffffff" strokeWidth={1.6} strokeLinecap="round" />
        </svg>
    );
}

function PredictionsInactive({ size = 24 }: TabIconProps) {
    return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden>
            <path transform={TRADE_SCALE} d={TRADE_D} stroke="#9ea1b0" strokeWidth={1.6} strokeLinecap="round" />
        </svg>
    );
}

function ProfileActive({ size = 24 }: TabIconProps) {
    return (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
            <path
                fill="#ffffff"
                d="M 18.140625 21.621094 C 17.261719 21.878906 16.21875 22 15 22 L 9 22 C 7.78125 22 6.738281 21.878906 5.859375 21.621094 C 6.078125 19.019531 8.75 16.96875 12 16.96875 C 15.25 16.96875 17.921875 19.019531 18.140625 21.621094 Z M 18.140625 21.621094 "
            />
            <path
                fill="#ffffff"
                d="M 18.140625 21.621094 L 18.351562 22.339844 C 18.695312 22.238281 18.917969 21.910156 18.886719 21.558594 Z M 5.859375 21.621094 L 5.113281 21.558594 C 5.082031 21.910156 5.304688 22.238281 5.648438 22.339844 Z M 17.925781 20.902344 C 17.136719 21.132812 16.175781 21.25 15 21.25 L 15 22.75 C 16.265625 22.75 17.382812 22.625 18.351562 22.339844 Z M 15 21.25 L 9 21.25 L 9 22.75 L 15 22.75 Z M 9 21.25 C 7.824219 21.25 6.863281 21.132812 6.074219 20.902344 L 5.648438 22.339844 C 6.617188 22.625 7.734375 22.75 9 22.75 Z M 6.605469 21.683594 C 6.785156 19.589844 9.007812 17.71875 12 17.71875 L 12 16.21875 C 8.492188 16.21875 5.375 18.449219 5.113281 21.558594 Z M 12 17.71875 C 14.992188 17.71875 17.214844 19.589844 17.394531 21.683594 L 18.886719 21.558594 C 18.625 18.449219 15.507812 16.21875 12 16.21875 Z M 12 17.71875 "
            />
            <path
                fill="#ffffff"
                d="M 5.859375 21.621094 L 5.65625 22.339844 C 5.871094 22.402344 6.101562 22.363281 6.285156 22.238281 C 6.472656 22.109375 6.589844 21.90625 6.605469 21.683594 Z M 18.140625 21.621094 L 17.394531 21.683594 C 17.410156 21.90625 17.527344 22.109375 17.714844 22.238281 C 17.898438 22.363281 18.128906 22.402344 18.34375 22.339844 Z M 15 1.25 L 9 1.25 L 9 2.75 L 15 2.75 Z M 9 1.25 C 6.425781 1.25 4.429688 1.761719 3.09375 3.09375 C 1.761719 4.429688 1.25 6.425781 1.25 9 L 2.75 9 C 2.75 6.574219 3.238281 5.070312 4.15625 4.15625 C 5.070312 3.238281 6.574219 2.75 9 2.75 Z M 1.25 9 L 1.25 15 L 2.75 15 L 2.75 9 Z M 1.25 15 C 1.25 16.949219 1.542969 18.5625 2.261719 19.8125 C 2.996094 21.09375 4.136719 21.910156 5.65625 22.339844 L 6.0625 20.898438 C 4.863281 20.558594 4.074219 19.957031 3.558594 19.066406 C 3.027344 18.140625 2.75 16.828125 2.75 15 Z M 6.605469 21.683594 C 6.785156 19.589844 9.007812 17.71875 12 17.71875 L 12 16.21875 C 8.492188 16.21875 5.375 18.449219 5.113281 21.558594 Z M 12 17.71875 C 14.992188 17.71875 17.214844 19.589844 17.394531 21.683594 L 18.886719 21.558594 C 18.625 18.449219 15.507812 16.21875 12 16.21875 Z M 18.34375 22.339844 C 19.863281 21.910156 21.003906 21.09375 21.738281 19.8125 C 22.457031 18.5625 22.75 16.949219 22.75 15 L 21.25 15 C 21.25 16.828125 20.972656 18.140625 20.441406 19.066406 C 19.925781 19.957031 19.136719 20.558594 17.9375 20.898438 Z M 22.75 15 L 22.75 9 L 21.25 9 L 21.25 15 Z M 22.75 9 C 22.75 6.425781 22.238281 4.429688 20.90625 3.09375 C 19.570312 1.761719 17.574219 1.25 15 1.25 L 15 2.75 C 17.425781 2.75 18.929688 3.238281 19.84375 4.15625 C 20.761719 5.070312 21.25 6.574219 21.25 9 Z M 22.75 9 "
            />
            <path
                fill="#ffffff"
                d="M 12 7.101562 C 10.019531 7.101562 8.421875 8.699219 8.421875 10.679688 C 8.421875 12.660156 10.019531 14.269531 12 14.269531 C 13.980469 14.269531 15.578125 12.660156 15.578125 10.679688 C 15.578125 8.699219 13.980469 7.101562 12 7.101562 Z M 12 7.101562 "
            />
        </svg>
    );
}

function ProfileInactive({ size = 24 }: TabIconProps) {
    return (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
            <path
                fill="#9ea1b0"
                d="M 18.140625 21.621094 L 18.351562 22.339844 C 18.695312 22.238281 18.917969 21.910156 18.886719 21.558594 Z M 5.859375 21.621094 L 5.113281 21.558594 C 5.082031 21.910156 5.304688 22.238281 5.648438 22.339844 Z M 17.925781 20.902344 C 17.136719 21.132812 16.175781 21.25 15 21.25 L 15 22.75 C 16.265625 22.75 17.382812 22.625 18.351562 22.339844 Z M 15 21.25 L 9 21.25 L 9 22.75 L 15 22.75 Z M 9 21.25 C 7.824219 21.25 6.863281 21.132812 6.074219 20.902344 L 5.648438 22.339844 C 6.617188 22.625 7.734375 22.75 9 22.75 Z M 6.605469 21.683594 C 6.785156 19.589844 9.007812 17.71875 12 17.71875 L 12 16.21875 C 8.492188 16.21875 5.375 18.449219 5.113281 21.558594 Z M 12 17.71875 C 14.992188 17.71875 17.214844 19.589844 17.394531 21.683594 L 18.886719 21.558594 C 18.625 18.449219 15.507812 16.21875 12 16.21875 Z M 12 17.71875 "
            />
            <path
                fill="#9ea1b0"
                d="M 5.859375 21.621094 L 5.65625 22.339844 C 5.871094 22.402344 6.101562 22.363281 6.285156 22.238281 C 6.472656 22.109375 6.589844 21.90625 6.605469 21.683594 Z M 18.140625 21.621094 L 17.394531 21.683594 C 17.410156 21.90625 17.527344 22.109375 17.714844 22.238281 C 17.898438 22.363281 18.128906 22.402344 18.34375 22.339844 Z M 15 1.25 L 9 1.25 L 9 2.75 L 15 2.75 Z M 9 1.25 C 6.425781 1.25 4.429688 1.761719 3.09375 3.09375 C 1.761719 4.429688 1.25 6.425781 1.25 9 L 2.75 9 C 2.75 6.574219 3.238281 5.070312 4.15625 4.15625 C 5.070312 3.238281 6.574219 2.75 9 2.75 Z M 1.25 9 L 1.25 15 L 2.75 15 L 2.75 9 Z M 1.25 15 C 1.25 16.949219 1.542969 18.5625 2.261719 19.8125 C 2.996094 21.09375 4.136719 21.910156 5.65625 22.339844 L 6.0625 20.898438 C 4.863281 20.558594 4.074219 19.957031 3.558594 19.066406 C 3.027344 18.140625 2.75 16.828125 2.75 15 Z M 6.605469 21.683594 C 6.785156 19.589844 9.007812 17.71875 12 17.71875 L 12 16.21875 C 8.492188 16.21875 5.375 18.449219 5.113281 21.558594 Z M 12 17.71875 C 14.992188 17.71875 17.214844 19.589844 17.394531 21.683594 L 18.886719 21.558594 C 18.625 18.449219 15.507812 16.21875 12 16.21875 Z M 18.34375 22.339844 C 19.863281 21.910156 21.003906 21.09375 21.738281 19.8125 C 22.457031 18.5625 22.75 16.949219 22.75 15 L 21.25 15 C 21.25 16.828125 20.972656 18.140625 20.441406 19.066406 C 19.925781 19.957031 19.136719 20.558594 17.9375 20.898438 Z M 22.75 15 L 22.75 9 L 21.25 9 L 21.25 15 Z M 22.75 9 C 22.75 6.425781 22.238281 4.429688 20.90625 3.09375 C 19.570312 1.761719 17.574219 1.25 15 1.25 L 15 2.75 C 17.425781 2.75 18.929688 3.238281 19.84375 4.15625 C 20.761719 5.070312 21.25 6.574219 21.25 9 Z M 12 13.421875 C 10.4375 13.421875 9.171875 12.148438 9.171875 10.578125 L 7.671875 10.578125 C 7.671875 12.972656 9.601562 14.921875 12 14.921875 Z M 9.171875 10.578125 C 9.171875 9.015625 10.433594 7.75 12 7.75 L 12 6.25 C 9.605469 6.25 7.671875 8.1875 7.671875 10.578125 Z M 12 7.75 C 13.566406 7.75 14.828125 9.015625 14.828125 10.578125 L 16.328125 10.578125 C 16.328125 8.1875 14.394531 6.25 12 6.25 Z M 14.828125 10.578125 C 14.828125 12.148438 13.5625 13.421875 12 13.421875 L 12 14.921875 C 14.398438 14.921875 16.328125 12.972656 16.328125 10.578125 Z M 14.828125 10.578125 "
            />
            <path
                fill="#9ea1b0"
                d="M 14.828125 10.578125 C 14.828125 12.148438 13.5625 13.421875 12 13.421875 L 12 14.921875 C 14.398438 14.921875 16.328125 12.972656 16.328125 10.578125 Z M 12 13.421875 C 10.4375 13.421875 9.171875 12.148438 9.171875 10.578125 L 7.671875 10.578125 C 7.671875 12.972656 9.601562 14.921875 12 14.921875 Z M 9.171875 10.578125 C 9.171875 9.015625 10.433594 7.75 12 7.75 L 12 6.25 C 9.605469 6.25 7.671875 8.1875 7.671875 10.578125 Z M 12 7.75 C 13.566406 7.75 14.828125 9.015625 14.828125 10.578125 L 16.328125 10.578125 C 16.328125 8.1875 14.394531 6.25 12 6.25 Z M 12 7.75 "
            />
        </svg>
    );
}

function SearchActive({ size = 24 }: TabIconProps) {
    return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="#ffffff" aria-hidden>
            <path
                fillRule="evenodd"
                clipRule="evenodd"
                d="M20.75 19.51 19.51 20.75 17.03 18.27 17.65 17.65 18.27 17.03Z M19 11.13C19 15.48 15.48 19 11.13 19 6.78 19 3.25 15.48 3.25 11.13 3.25 6.78 6.78 3.25 11.13 3.25 15.48 3.25 19 6.78 19 11.13Z"
            />
        </svg>
    );
}

function SearchInactive({ size = 24 }: TabIconProps) {
    return (
        <svg
            width={size}
            height={size}
            viewBox="0 0 24 24"
            fill="none"
            stroke="#9ea1b0"
            strokeWidth={1.6}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden
        >
            <path d="M17.52 17.52 20 20M18 11C18 14.87 14.87 18 11 18 7.13 18 4 14.87 4 11 4 7.13 7.13 4 11 4 14.87 4 18 7.13 18 11Z" />
        </svg>
    );
}

function WalletActive({ size = 24 }: TabIconProps) {
    return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="#ffffff" aria-hidden>
            <path
                transform={WALLET_SCALE}
                fillRule="evenodd"
                clipRule="evenodd"
                d="M4.56 7.62 21.19 7.62 21.19 19.88 4.56 19.88 4.56 18.12 2.81 18.12 2.81 5.87 4.56 5.87Z M15.93 14.62 17.68 14.62 17.68 12.88 15.93 12.88Z M19.44 5.88 4.56 5.88 4.56 4.12 19.44 4.12Z"
            />
        </svg>
    );
}

function WalletInactive({ size = 24 }: TabIconProps) {
    return (
        <svg
            width={size}
            height={size}
            viewBox="0 0 24 24"
            fill="none"
            stroke="#9ea1b0"
            strokeWidth={1.6}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden
        >
            <path
                transform={WALLET_SCALE}
                d="M4.56 19 20.31 19 20.31 8.5 3.69 8.5M3.69 18.12 3.69 8.5M3.69 8.5 3.69 5.87M4.56 5 19.44 5M16.81 12.88 16.81 14.62"
            />
        </svg>
    );
}

const TAB_ICONS: Record<BottomTab, { active: ComponentType<TabIconProps>; inactive: ComponentType<TabIconProps> }> = {
    home: { active: HomeActive, inactive: HomeInactive },
    search: { active: SearchActive, inactive: SearchInactive },
    wallet: { active: WalletActive, inactive: WalletInactive },
    predictions: { active: PredictionsActive, inactive: PredictionsInactive },
    notifications: { active: NotificationsActive, inactive: NotificationsInactive },
};

/** Native bottom-tab icon (active / inactive pair). */
export function TabBarIcon({ tab, active, size = 25 }: { tab: BottomTab; active: boolean; size?: number }) {
    const Icon = active ? TAB_ICONS[tab].active : TAB_ICONS[tab].inactive;
    return <Icon size={size} />;
}

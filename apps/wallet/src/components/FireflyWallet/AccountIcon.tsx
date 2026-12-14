import '#/components/FireflyWallet/AccountIcon.css';

import { cn } from '@dimensiondev/utils/cn';
import { memo, type ReactNode } from 'react';

import type { PortfolioAccount } from '#/components/FireflyWallet/accountActions.js';

/**
 * Colored sub-account badge used by the picker sheet (Figma 2960:4500). The badges are redrawn
 * from the wallet's svg assets with the parts that move on hover split into named groups; the
 * picker row marks itself with `data-icon-playing` while the one-shot hover animation runs (see
 * AccountIcon.css), where every glyph has its own keyframes but shares one duration and easing.
 */
/** The Cards account badge: gradient `#ec4e9d → #6b56d6` with a card glyph (FW-8222). */
export function CardsAccountIcon({ size, className }: { size?: number; className?: string }) {
    return <AccountIcon account="cards" size={size} className={className} />;
}

export const AccountIcon = memo(function AccountIcon({
    account,
    size = 40,
    className,
}: {
    account: PortfolioAccount;
    size?: number;
    className?: string;
}) {
    let glyph: ReactNode;
    switch (account) {
        case 'tokens':
            glyph = (
                <>
                    <circle cx="20" cy="20" r="20" fill="#6B56D6" />
                    <g className="aci-coin">
                        <path
                            transform="translate(10 10)"
                            d="M10 1.66699V3.75033M10 3.75033C8.27414 3.75033 6.875 5.14944 6.875 6.87533C6.875 8.60122 8.08622 9.26234 10 10.0003C11.9138 10.7383 13.125 11.3994 13.125 13.1253C13.125 14.8512 11.7259 16.2503 10 16.2503M10 3.75033C11.7259 3.75033 13.125 5.14944 13.125 6.87533M10 16.2503V18.3337M10 16.2503C8.27414 16.2503 6.875 14.8512 6.875 13.1253"
                            stroke="#E9E7FF"
                            strokeWidth={1.5}
                        />
                    </g>
                </>
            );
            break;
        case 'predictions':
            glyph = (
                <>
                    <circle cx="20" cy="20" r="20" fill="#EC4E9D" />
                    <g className="aci-dial">
                        <path
                            transform="translate(10 10)"
                            d="M7.75 10H9.25M10.75 10H12.25M10 6.25V9.25M10 10.75V13.75"
                            stroke="#FFEBF5"
                            strokeWidth={1.5}
                        />
                    </g>
                    <path
                        transform="translate(10 10)"
                        d="M18 10C18 14.4183 14.4183 18 10 18C5.58172 18 2 14.4183 2 10C2 5.58172 5.58172 2 10 2C14.4183 2 18 5.58172 18 10Z"
                        stroke="#FFEBF5"
                        strokeWidth={1.5}
                    />
                </>
            );
            break;
        case 'perps': {
            const d =
                'M11.945 6.9948C13.6047 5.33508 16.295 5.33511 17.9548 6.9948C19.6145 8.65452 19.6145 11.3448 17.9548 13.0046C16.295 14.6642 13.6047 14.6643 11.945 13.0046L9.99968 11.0602L8.05534 13.0046C6.39561 14.6643 3.70531 14.6643 2.04558 13.0046C0.385849 11.3448 0.385849 8.65452 2.04558 6.9948C3.70531 5.33507 6.39561 5.33507 8.05534 6.9948L9.29265 8.2321L8.2321 9.29265L6.9948 8.05534C5.92085 6.9814 4.18007 6.9814 3.10612 8.05534C2.03218 9.12928 2.03218 10.8701 3.10612 11.944C4.18007 13.018 5.92085 13.018 6.9948 11.944L11.945 6.9948ZM16.8942 8.05534C15.8203 6.98144 14.0795 6.98141 13.0055 8.05534L11.0612 9.99968L13.0055 11.944C14.0795 13.0179 15.8203 13.0179 16.8942 11.944C17.9682 10.8701 17.9682 9.12928 16.8942 8.05534Z';
            glyph = (
                <>
                    <circle cx="20" cy="20" r="20" fill="url(#firefly-wallet-perps-gradient)" />
                    <path className="aci-ribbon" transform="translate(10 10)" d={d} fill="#EBFFF7" />
                    {/* Same path, normalized to length 1 so the dash offset runs one full lap
                        (the sidebar Perpetuals move, traced along the infinity outline). */}
                    <path
                        className="aci-runner"
                        transform="translate(10 10)"
                        d={d}
                        pathLength={1}
                        fill="none"
                        stroke="#EBFFF7"
                        strokeWidth={2.5}
                        strokeLinecap="round"
                    />
                    <defs>
                        <linearGradient
                            id="firefly-wallet-perps-gradient"
                            x1="0"
                            y1="0"
                            x2="40"
                            y2="40"
                            gradientUnits="userSpaceOnUse"
                        >
                            <stop stopColor="#10B981" />
                            <stop offset={1} stopColor="#059669" />
                        </linearGradient>
                    </defs>
                </>
            );
            break;
        }
        case 'cards':
            glyph = (
                <>
                    <circle cx="20" cy="20" r="20" fill="url(#firefly-wallet-cards-gradient)" />
                    <g className="aci-card">
                        <path
                            transform="translate(10 10)"
                            d="M12.1682 13.8021H7.83594M7.83507 6.19792H12.1728M7.08333 13.0553V6.94017M12.9167 6.94543V13.057M3.75 2.86458H16.25V17.1354H3.75V2.86458Z"
                            stroke="#E9E7FF"
                            strokeWidth={1.5}
                        />
                    </g>
                    <defs>
                        {/* Figma 1238:36695: 135deg accent/500 → primary/500. */}
                        <linearGradient
                            id="firefly-wallet-cards-gradient"
                            x1="0"
                            y1="0"
                            x2="40"
                            y2="40"
                            gradientUnits="userSpaceOnUse"
                        >
                            <stop stopColor="#EC4E9D" />
                            <stop offset={1} stopColor="#6B56D6" />
                        </linearGradient>
                    </defs>
                </>
            );
            break;
    }

    return (
        <svg
            width={size}
            height={size}
            viewBox="0 0 40 40"
            fill="none"
            className={cn('account-icon shrink-0', `aci-${account}`, className)}
        >
            {glyph}
        </svg>
    );
});

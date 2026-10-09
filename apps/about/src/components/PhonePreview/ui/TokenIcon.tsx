import { type ReactElement, useState } from 'react';

import { Flex } from '#/styled-system/jsx/index.js';

import { PHONE_FONT } from '#/fixtures/phonePreview/shared.js';

/**
 * Token logos, in priority order:
 *   1. a real `iconUrl` (token-image CDN), shown as an <img>;
 *   2. a built-in brand mark for ETH/WETH/USDC;
 *   3. a colored disc with the ticker initial.
 * A failed image falls through to (2)/(3), so a missing logo never breaks.
 */
function EthMark({ size }: { size: number }) {
    return (
        <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden>
            <circle cx="16" cy="16" r="16" fill="#627EEA" />
            <g fill="#fff">
                <path d="M16.5 4v8.87l7.5 3.35z" fillOpacity="0.6" />
                <path d="M16.5 4 9 16.22l7.5-3.35z" />
                <path d="M16.5 21.97v6.03L24 17.62z" fillOpacity="0.6" />
                <path d="M16.5 28v-6.03L9 17.62z" />
                <path d="M16.5 20.57 24 16.22l-7.5-3.35z" fillOpacity="0.2" />
                <path d="M9 16.22l7.5 4.35v-7.7z" fillOpacity="0.6" />
            </g>
        </svg>
    );
}

function UsdcMark({ size }: { size: number }) {
    return (
        <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden>
            <circle cx="16" cy="16" r="16" fill="#2775CA" />
            <text
                x="16"
                y="22.5"
                textAnchor="middle"
                fontSize="20"
                fontWeight="700"
                fontFamily={PHONE_FONT}
                fill="#fff"
            >
                $
            </text>
            <circle cx="16" cy="16" r="10" fill="none" stroke="#fff" strokeWidth="1.6" />
        </svg>
    );
}

const KNOWN: Record<string, (p: { size: number }) => ReactElement> = {
    ETH: EthMark,
    WETH: EthMark,
    USDC: UsdcMark,
};

export function TokenIcon({
    symbol,
    color,
    size = 30,
    iconUrl,
}: {
    symbol: string;
    color: string;
    size?: number;
    iconUrl?: string;
}) {
    const [imgFailed, setImgFailed] = useState(false);

    if (iconUrl && !imgFailed) {
        return (
            <img
                src={iconUrl}
                alt={symbol}
                width={size}
                height={size}
                onError={() => setImgFailed(true)}
                style={{ borderRadius: '50%', background: color, objectFit: 'cover', display: 'block', flexShrink: 0 }}
            />
        );
    }

    const Mark = KNOWN[symbol.toUpperCase()];
    if (Mark) return <Mark size={size} />;
    // fallback: colored disc with ticker initial (memecoins, unknown tokens)
    return (
        <Flex
            align="center"
            justify="center"
            flexShrink="0"
            style={{
                width: size,
                height: size,
                borderRadius: '50%',
                background: color,
                color: '#fff',
                fontSize: size * 0.4,
                fontWeight: 700,
            }}
        >
            {symbol.slice(0, 1)}
        </Flex>
    );
}

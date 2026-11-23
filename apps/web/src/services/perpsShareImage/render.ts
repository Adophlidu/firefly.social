// Perps position share card. Same family as the prediction cards (Firefly gradient, dark ticket,
// pixel side text), drawn entirely with satori: there is no pre-rendered frame to keep in sync.
import type { PerpsShareImageParams } from '#/helpers/perpsShareImage.js';
import { el, img, type SatoriNode } from '#/services/polymarketShareImage/satoriNode.js';

export const PERPS_SHARE_IMAGE_WIDTH = 750;
export const PERPS_SHARE_IMAGE_HEIGHT = 1060;

const W = PERPS_SHARE_IMAGE_WIDTH;
const H = PERPS_SHARE_IMAGE_HEIGHT;

const GREEN_GRADIENT = 'linear-gradient(180deg, #63ffc1, #0cbb75)';
const RED_GRADIENT = 'linear-gradient(180deg, #ff9090, #fa4646)';
const TEXT_SECOND = 'rgba(255,255,255,0.6)';
const TICKET_BG = '#07080a';

export interface PerpsShareImageAssets {
    /** Coin icon (PNG data URI) or null → render the coin initial. */
    coinIcon: string | null;
    /** Background the app gives this coin's icon, when it has one. */
    coinIconBackground?: string;
    /** User avatar (data URI) or null → render the name initial. */
    avatar: string | null;
}

function svgDataUri(svg: string) {
    return `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;
}

const SPARKLE = svgDataUri(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><path fill="#fff" d="M24 0c1.6 13.6 10.4 22.4 24 24-13.6 1.6-22.4 10.4-24 24C22.4 34.4 13.6 25.6 0 24 13.6 22.400 22.400 13.600 24 0z"/></svg>',
);

function pixelMark(flipped: boolean) {
    const transform = flipped ? ' transform="translate(90,24) scale(-1,-1)"' : '';
    return img(
        svgDataUri(
            `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 90 24"><g fill="#fff"${transform}><path d="M0 8h8v8H0zM8 0h8v8H8zM8 16h8v8H8z"/><path d="M37 8h8v8h-8zM45 0h8v8h-8z"/><path d="M82 8h8v8h-8zM74 0h8v8h-8zM74 16h8v8h-8z"/></g></svg>`,
        ),
        90,
        24,
    );
}

function dots(): SatoriNode {
    return el(
        'div',
        { flexDirection: 'column', gap: 6, alignItems: 'center' },
        ...Array.from({ length: 5 }, () => el('div', { width: 3, height: 3, background: '#fff' })),
    );
}

function sparkles(style: Record<string, string | number>): SatoriNode {
    return el(
        'div',
        { position: 'absolute', flexDirection: 'column', alignItems: 'center', gap: 14, ...style },
        dots(),
        img(SPARKLE, 48, 48),
        img(SPARKLE, 48, 48),
        dots(),
    );
}

/** The product name running down a frame edge. */
function sideText(side: 'left' | 'right'): SatoriNode {
    const length = 480;
    return el(
        'div',
        {
            position: 'absolute',
            width: length,
            height: 40,
            left: side === 'left' ? 37 - length / 2 : W - 37 - length / 2,
            top: side === 'left' ? 760 : 252,
            transform: side === 'left' ? 'rotate(-90deg)' : 'rotate(90deg)',
            alignItems: 'center',
            justifyContent: 'center',
            fontFamily: 'Bedstead',
            fontWeight: 700,
            fontSize: 34,
            letterSpacing: 5,
        },
        'FIREFLY PERPS',
    );
}

function pill(text: string, style: Record<string, string | number>): SatoriNode {
    return el(
        'div',
        {
            height: 44,
            padding: '0 18px',
            borderRadius: 22,
            alignItems: 'center',
            fontSize: 24,
            fontWeight: 700,
            ...style,
        },
        text,
    );
}

function stat(label: string, value: string, alignItems: 'flex-start' | 'flex-end'): SatoriNode {
    return el(
        'div',
        { flexDirection: 'column', gap: 8, alignItems },
        el('div', { fontSize: 22, color: TEXT_SECOND }, label),
        el('div', { fontSize: 34, fontWeight: 700 }, value),
    );
}

function initial(text: string, size: number, background: string): SatoriNode {
    return el(
        'div',
        {
            width: size,
            height: size,
            borderRadius: size / 2,
            background,
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: Math.round(size * 0.46),
            fontWeight: 700,
        },
        (text.trim()[0] ?? '?').toUpperCase(),
    );
}

/** `+38.42%` / `-21.07%`; past ±10,000% the decimals go, so the hero line always fits. */
export function formatPerpsShareRoe(roe: number): string {
    const sign = roe < 0 ? '-' : '+';
    const value = Math.abs(roe);
    return `${sign}${value >= 10_000 ? Math.round(value).toLocaleString('en-US') : value.toFixed(2)}%`;
}

export function buildPerpsShareTree(params: PerpsShareImageParams, assets: PerpsShareImageAssets): SatoriNode {
    const isUp = params.roe >= 0;
    const isLong = params.side === 'long';
    const coinName = params.coin.split(':').pop() ?? params.coin;
    const roe = formatPerpsShareRoe(params.roe);
    // The hero shrinks with its length so six-digit returns stay inside the ticket.
    const heroSize = roe.length <= 8 ? 112 : roe.length <= 10 ? 88 : 68;

    const coinIcon = assets.coinIcon
        ? el(
              'div',
              {
                  width: 88,
                  height: 88,
                  borderRadius: 44,
                  background: assets.coinIconBackground || '#fff',
                  overflow: 'hidden',
              },
              img(assets.coinIcon, 88, 88, { borderRadius: 44 }),
          )
        : initial(coinName, 88, 'rgba(255,255,255,0.18)');

    return el(
        'div',
        {
            width: W,
            height: H,
            position: 'relative',
            background: 'linear-gradient(180deg, #6b57d6 0%, #b984ee 55%, #ffa3d3 100%)',
            fontFamily: 'Inter, NotoSansSC',
            color: '#fff',
        },
        el('div', { position: 'absolute', left: 32, top: 36 }, pixelMark(false)),
        el('div', { position: 'absolute', right: 32, bottom: 40 }, pixelMark(true)),
        sideText('left'),
        sideText('right'),
        sparkles({ left: 13, top: 266 }),
        sparkles({ right: 13, top: 548 }),
        el(
            'div',
            {
                position: 'absolute',
                left: 0,
                width: W,
                bottom: 44,
                justifyContent: 'center',
                fontFamily: 'Bedstead',
                fontWeight: 700,
                fontSize: 30,
            },
            'firefly.social',
        ),

        el(
            'div',
            {
                position: 'absolute',
                left: 75,
                top: 140,
                width: 600,
                height: 802,
                borderRadius: 56,
                background: TICKET_BG,
                flexDirection: 'column',
                overflow: 'hidden',
            },
            // A glow in the colour of the result, behind the hero number.
            el('div', {
                position: 'absolute',
                left: 0,
                top: 200,
                width: 600,
                height: 470,
                backgroundImage: `radial-gradient(ellipse at 50% 45%, ${isUp ? 'rgba(12,187,117,0.22)' : 'rgba(250,70,70,0.22)'} 0%, rgba(7,8,10,0) 68%)`,
            }),
            // Stub: what was traded.
            el(
                'div',
                { height: 200, padding: '0 44px', alignItems: 'center', gap: 22 },
                coinIcon,
                el(
                    'div',
                    { flexDirection: 'column', gap: 12 },
                    el('div', { fontSize: 44, fontWeight: 700 }, `${coinName}-USDC`),
                    el(
                        'div',
                        { gap: 10 },
                        pill(isLong ? 'Long' : 'Short', {
                            background: isLong ? 'rgba(12,187,117,0.18)' : 'rgba(250,70,70,0.18)',
                            color: isLong ? '#3fe0a0' : '#ff7a7a',
                        }),
                        pill(`${params.leverage}x`, { background: 'rgba(255,255,255,0.12)' }),
                    ),
                ),
            ),
            // Body: the result.
            el(
                'div',
                { flex: 1, flexDirection: 'column', alignItems: 'center', padding: '54px 44px 0' },
                el('div', { fontSize: 26, color: TEXT_SECOND, letterSpacing: 2 }, 'PNL (ROE)'),
                el(
                    'div',
                    {
                        marginTop: 10,
                        fontSize: heroSize,
                        fontWeight: 700,
                        lineHeight: 1.1,
                        backgroundImage: isUp ? GREEN_GRADIENT : RED_GRADIENT,
                        backgroundClip: 'text',
                        color: 'transparent',
                    },
                    roe,
                ),
                el(
                    'div',
                    {
                        marginTop: 60,
                        width: '100%',
                        justifyContent: 'space-between',
                        padding: '28px 32px',
                        borderRadius: 28,
                        background: 'rgba(255,255,255,0.06)',
                    },
                    stat('Entry Price', params.entryPrice, 'flex-start'),
                    stat('Mark Price', params.markPrice, 'flex-end'),
                ),
            ),
            // Foot: who.
            el(
                'div',
                { height: 132, padding: '0 44px', alignItems: 'center' },
                el(
                    'div',
                    { alignItems: 'center', gap: 16 },
                    assets.avatar
                        ? img(assets.avatar, 56, 56, { borderRadius: 28 })
                        : initial(params.identity.displayName, 56, 'linear-gradient(135deg, #e64cff, #6b57d6)'),
                    el(
                        'div',
                        {
                            display: 'block',
                            fontSize: 28,
                            fontWeight: 700,
                            maxWidth: 440,
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                        },
                        params.identity.displayName,
                    ),
                ),
            ),
        ),
        // Perforation between stub and body: two notches and a line.
        el('div', {
            position: 'absolute',
            left: 59,
            top: 324,
            width: 32,
            height: 32,
            borderRadius: 16,
            background: '#8566dc',
        }),
        el('div', {
            position: 'absolute',
            left: 659,
            top: 324,
            width: 32,
            height: 32,
            borderRadius: 16,
            background: '#8566dc',
        }),
        el('div', { position: 'absolute', left: 91, top: 339, width: 568, height: 2, background: '#b98cf0' }),
    );
}

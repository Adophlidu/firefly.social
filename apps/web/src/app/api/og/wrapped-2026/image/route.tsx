import { ImageResponse } from 'next/og.js';
import type { NextRequest } from 'next/server.js';

import { createProxyImageResponse } from '#/helpers/createProxyImageResponse.js';
import { getDefaultOgImageUrl } from '#/helpers/getDefaultOgImageUrl.js';
import { withRequestErrorHandler } from '#/helpers/withRequestErrorHandler.js';
import { readWrappedReviewUid, type Wrapped2026OgCard, wrapped2026OgCard } from '#/helpers/wrapped2026Og.js';
import { getFireflyActivityInfo } from '#/providers/firefly/activity/getFireflyActivityInfo.js';
import { getAllRelatedProfileInfo } from '#/providers/firefly/endpoint/getAllRelatedProfileInfo.js';
import { getSavedYearReview } from '#/providers/firefly/endpoint/getSavedYearReview.js';
import { getSatoriFonts } from '#/services/getSatoriFonts.js';

const OG_CACHE = 'public, s-maxage=300, max-age=300';
const NUM = 'Archivo Black';
const SANS = 'Space Grotesk';

function Stat({ label, value, text }: { label: string; value: string; text?: boolean }) {
    return (
        <div
            style={{
                display: 'flex',
                flexDirection: 'column',
                width: 268,
                background: 'rgba(255,255,255,0.95)',
                color: '#120a2a',
                border: '3px solid #120a2a',
                borderRadius: 18,
                padding: '16px 18px',
            }}
        >
            <div style={{ height: 24, fontSize: 18, fontWeight: 700, fontFamily: SANS, color: '#5d5676' }}>{label}</div>
            <div
                style={{
                    marginTop: 6,
                    fontSize: text ? 28 : 42,
                    fontFamily: text ? SANS : NUM,
                    fontWeight: text ? 700 : 400,
                    lineHeight: 1,
                }}
            >
                {value}
            </div>
        </div>
    );
}

function DotGrid() {
    const dots = [];
    for (let row = 0; row < 25; row += 1) {
        for (let col = 0; col < 48; col += 1) {
            dots.push(
                <circle
                    key={`${col}-${row}`}
                    cx={col * 26 + 13}
                    cy={row * 26 + 13}
                    r={2.2}
                    fill="#ffffff"
                    opacity={0.28}
                />,
            );
        }
    }

    return (
        <svg width="1200" height="630" style={{ position: 'absolute', top: 0, left: 0 }}>
            {dots}
        </svg>
    );
}

function SantaHat() {
    return (
        <svg width="180" height="136" viewBox="-8 -8 184 136">
            <path
                d="M14 86 C18 40 60 8 104 14 C138 18 150 44 150 70 L150 86 Z"
                fill="#E8263B"
                stroke="#120A2A"
                strokeWidth="5"
                strokeLinejoin="round"
            />
            <path d="M104 14 C138 18 150 44 150 70 L128 70 C126 48 118 30 96 22 Z" fill="#C4162B" opacity="0.55" />
            <rect x="4" y="80" width="152" height="32" rx="16" fill="#FFFFFF" stroke="#120A2A" strokeWidth="5" />
            <circle cx="146" cy="22" r="15" fill="#FFFFFF" stroke="#120A2A" strokeWidth="5" />
        </svg>
    );
}

function WrappedOgImage({ card }: { card: Wrapped2026OgCard }) {
    return (
        <div
            style={{
                width: '100%',
                height: '100%',
                display: 'flex',
                position: 'relative',
                overflow: 'visible',
                background: '#1e3cff',
                color: '#ffffff',
                fontFamily: SANS,
            }}
        >
            <DotGrid />
            <div
                style={{
                    position: 'absolute',
                    top: -70,
                    right: -40,
                    width: 220,
                    height: 220,
                    borderRadius: 999,
                    background: '#ffe23d',
                }}
            />
            <div
                style={{
                    position: 'absolute',
                    left: -80,
                    bottom: -120,
                    width: 320,
                    height: 320,
                    borderRadius: 999,
                    background: '#d6186f',
                }}
            />
            <div
                style={{
                    position: 'relative',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    overflow: 'visible',
                    width: '100%',
                    height: '100%',
                    padding: '42px 56px 36px',
                }}
            >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div
                        style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 14,
                            background: '#120a2a',
                            color: '#ffffff',
                            borderRadius: 999,
                            padding: '14px 28px',
                            fontFamily: NUM,
                            fontWeight: 400,
                            fontSize: 28,
                            letterSpacing: 3.9,
                        }}
                    >
                        <div>FIREFLY</div>
                        <div style={{ color: '#ffe23d' }}>WRAPPED</div>
                        <div>· Christmas</div>
                    </div>
                    <div
                        style={{
                            display: 'flex',
                            background: '#ffe23d',
                            color: '#120a2a',
                            border: '3px solid #120a2a',
                            borderRadius: 999,
                            padding: '8px 18px',
                            fontSize: 22,
                            fontFamily: SANS,
                            fontWeight: 700,
                            letterSpacing: 1.3,
                        }}
                    >
                        Christmas edition
                    </div>
                </div>
                <div
                    style={{
                        display: 'flex',
                        alignItems: 'flex-end',
                        justifyContent: 'space-between',
                        overflow: 'visible',
                        gap: 28,
                    }}
                >
                    <div style={{ display: 'flex', flexDirection: 'column', overflow: 'visible', width: 500 }}>
                        <div style={{ fontSize: 32, fontFamily: SANS, fontWeight: 700, lineHeight: 1.1 }}>
                            {card.username}'s
                        </div>
                        <div
                            style={{
                                display: 'flex',
                                position: 'relative',
                                overflow: 'visible',
                                alignSelf: 'flex-start',
                                marginTop: 4,
                                paddingTop: 80,
                                paddingRight: 72,
                                paddingLeft: 12,
                            }}
                        >
                            <div
                                style={{
                                    fontSize: 164,
                                    fontFamily: NUM,
                                    fontWeight: 400,
                                    lineHeight: 0.82,
                                    letterSpacing: -8.2,
                                    color: '#ffe23d',
                                    textShadow: '7px 7px 0 #120a2a',
                                }}
                            >
                                2026
                            </div>
                            <div
                                style={{
                                    display: 'flex',
                                    position: 'absolute',
                                    overflow: 'visible',
                                    right: 18,
                                    top: 0,
                                    transform: 'rotate(22deg)',
                                }}
                            >
                                <SantaHat />
                            </div>
                        </div>
                        <div
                            style={{
                                marginTop: 8,
                                fontSize: 36,
                                fontFamily: SANS,
                                fontWeight: 700,
                                color: '#ffe23d',
                                lineHeight: 1.05,
                            }}
                        >
                            got a Santa hat
                        </div>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                        <div style={{ display: 'flex', gap: 16 }}>
                            <Stat label="Posts this year" value={card.posts} />
                            <Stat label="Most likes" value={card.likes} />
                        </div>
                        <div style={{ display: 'flex', gap: 16 }}>
                            <Stat label="Most traded" value={card.market} text={card.marketIsText} />
                            <Stat label="Best win-rate month" value={card.win} text={card.win !== '-'} />
                        </div>
                    </div>
                </div>
                <div
                    style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        fontSize: 24,
                        fontFamily: SANS,
                        fontWeight: 700,
                    }}
                >
                    <div>See your own 2026 on Firefly</div>
                    <div>firefly.social</div>
                </div>
            </div>
        </div>
    );
}

async function fallbackImage() {
    const activity = await getFireflyActivityInfo('wrapped-2026').catch(() => null);
    return createProxyImageResponse(activity?.open_graph_url || getDefaultOgImageUrl());
}

export const GET = withRequestErrorHandler()(async (request: NextRequest) => {
    const uid = readWrappedReviewUid(
        request.nextUrl.searchParams.get('uid') ?? undefined,
        request.nextUrl.searchParams.get('sid') ?? undefined,
    );
    if (!uid) return fallbackImage();

    const [review, profiles] = await Promise.all([
        getSavedYearReview(uid).catch(() => null),
        getAllRelatedProfileInfo({ uid }, false).catch(() => null),
    ]);
    if (!review || review.status !== 'done' || !review.result) return fallbackImage();

    const card = wrapped2026OgCard(profiles?.account?.displayName ?? 'Firefly', review.result);
    return new ImageResponse(<WrappedOgImage card={card} />, {
        width: 1200,
        height: 630,
        fonts: await getSatoriFonts(['Archivo Black', 'Space Grotesk', 'NotoSansSC']),
        headers: {
            'Cache-Control': OG_CACHE,
            'X-Robots-Tag': 'noindex',
        },
    });
});

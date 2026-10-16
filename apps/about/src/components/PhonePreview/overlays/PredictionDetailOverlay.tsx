import { ChevronLeftIcon } from '@dimensiondev/icons/ChevronLeftIcon';

import { DEMO_TARGET } from '#/components/PhonePreview/demo/targets.js';
import { usePhoneApp } from '#/components/PhonePreview/state.js';
import { type DetailMarket, PREDICTION_DETAIL } from '#/fixtures/phonePreview/flowC.js';
import { C } from '#/fixtures/phonePreview/shared.js';
import { Box, Flex, styled } from '#/styled-system/jsx/index.js';

const D = PREDICTION_DETAIL;

const CHART_H = 150;
const CHART_VB_H = 130;

/** Decorative multi-line price chart (not data-driven). */
function Chart() {
    const lines = [
        { color: '#facc15', d: 'M0 70 C 40 30, 70 90, 110 55 S 180 20, 220 40 S 300 10, 340 5', end: 5 },
        { color: '#ec4899', d: 'M0 95 C 50 60, 90 110, 130 70 S 210 95, 250 60 S 320 70, 340 50', end: 50 },
        { color: '#f97316', d: 'M0 55 C 40 80, 80 40, 120 75 S 200 95, 250 70 S 320 30, 340 30', end: 30 },
        { color: '#60a5fa', d: 'M0 80 C 40 95, 80 100, 120 110 S 220 120, 260 118 S 320 118, 340 118', end: 118 },
    ];
    return (
        <Box position="relative" style={{ height: CHART_H }}>
            <svg viewBox="0 0 340 130" width="100%" height={CHART_H} preserveAspectRatio="none" aria-hidden>
                {[0, 32, 64, 96, 128].map((y) => (
                    <line key={y} x1="0" y1={y} x2="340" y2={y} stroke="rgba(255,255,255,0.06)" strokeWidth="1" />
                ))}
                {lines.map((l, i) => (
                    <path
                        key={l.color}
                        d={l.d}
                        fill="none"
                        stroke={l.color}
                        strokeWidth="2"
                        pathLength={1}
                        style={{ strokeDasharray: 1, animation: `ff-draw 0.9s ease ${0.1 + i * 0.12}s both` }}
                    />
                ))}
            </svg>
            {/* end dots as real circles in screen space (the SVG is stretched, so
                drawing them inside would make ovals) */}
            {lines.map((l, i) => (
                <Box
                    key={l.color}
                    position="absolute"
                    style={{
                        left: '100%',
                        top: (l.end / CHART_VB_H) * CHART_H,
                        width: 7,
                        height: 7,
                        borderRadius: '50%',
                        background: l.color,
                        transform: 'translate(-50%, -50%)',
                        animation: `ff-fade-in 0.3s ease ${0.9 + i * 0.12}s both`,
                    }}
                />
            ))}
        </Box>
    );
}

/** A market Buy button — module-level so its DOM node stays stable across
 *  re-renders (the demo caches the element before clicking it). */
function BuyBtn({
    side,
    color,
    bg,
    dataDemo,
    onClick,
}: {
    side: 'Yes' | 'No';
    color: string;
    bg: string;
    dataDemo?: string;
    onClick: () => void;
}) {
    return (
        <styled.button
            type="button"
            onClick={onClick}
            data-demo={dataDemo}
            flex="1"
            style={{
                border: 'none',
                background: bg,
                color,
                borderRadius: 10,
                padding: '11px 0',
                fontSize: 14,
                fontWeight: 700,
            }}
        >
            Buy {side}
        </styled.button>
    );
}

function MarketRow({ market, demo }: { market: DetailMarket; demo?: boolean }) {
    const { dispatch } = usePhoneApp();
    const openOrder = (side: 'Yes' | 'No') =>
        dispatch({
            type: 'OPEN_ORDER',
            draft: {
                marketId: `${D.question}-${market.label}-${side}`,
                question: `${D.question} (${market.label})`,
                topicEmoji: '₿',
                side,
                priceCents: side === 'Yes' ? market.yesCents : market.noCents,
                amountUsd: 20,
            },
        });

    return (
        <Box style={{ padding: '14px 0', borderTop: `1px solid ${C.hairline}` }}>
            <Flex align="baseline" justify="space-between">
                <span style={{ fontSize: 19, fontWeight: 800, color: C.textMain }}>{market.label}</span>
                <span style={{ fontSize: 22, fontWeight: 800, color: C.textMain }}>{market.percent}%</span>
            </Flex>
            <span style={{ fontSize: 11.5, color: C.textFaint }}>${market.vol} Vol.</span>

            <Flex justify="space-between" mt="8px" style={{ fontSize: 12.5, fontWeight: 700 }}>
                <span style={{ color: C.green }}>Yes {market.yesCents}¢</span>
                <span style={{ color: C.red }}>No {market.noCents}¢</span>
            </Flex>
            <Flex style={{ height: 5, borderRadius: 999, overflow: 'hidden', gap: 2, marginTop: 5 }}>
                <Box style={{ width: `${market.yesCents}%`, background: C.green }} />
                <Box style={{ flex: 1, background: C.red }} />
            </Flex>

            <Flex gap="8px" mt="10px">
                <BuyBtn
                    side="Yes"
                    color={C.green}
                    bg="rgba(54,226,155,0.16)"
                    dataDemo={demo ? DEMO_TARGET.predMarketBuy : undefined}
                    onClick={() => openOrder('Yes')}
                />
                <BuyBtn side="No" color={C.red} bg="rgba(239,68,68,0.16)" onClick={() => openOrder('No')} />
            </Flex>
        </Box>
    );
}

/** Polymarket-style prediction detail page. Order placement happens from the markets. */
export function PredictionDetailOverlay() {
    const { state, dispatch } = usePhoneApp();
    if (!state.predictionDetailOpen) return null;

    return (
        <Flex
            direction="column"
            position="absolute"
            animation="ff-push-in 0.3s cubic-bezier(0.16,1,0.3,1) both"
            style={{ top: 44, left: 0, right: 0, bottom: 0, zIndex: 45, background: C.bg }}
        >
            {/* header */}
            <Flex
                align="center"
                flexShrink="0"
                style={{ height: 50, padding: '0 12px', borderBottom: `1px solid ${C.hairline}`, color: C.textMain }}
            >
                <button
                    type="button"
                    onClick={() => dispatch({ type: 'CLOSE_PREDICTION_DETAIL' })}
                    style={{ border: 'none', background: 'none', color: C.textMain, display: 'flex', padding: 4 }}
                    aria-label="Back"
                >
                    <ChevronLeftIcon width={28} height={28} />
                </button>
                <span style={{ flex: 1, textAlign: 'center', fontSize: 16, fontWeight: 700, marginRight: 32 }}>
                    {D.title}
                </span>
            </Flex>

            <Box
                flex="1"
                minH="0"
                overflowY="auto"
                data-demo={DEMO_TARGET.predDetailScroll}
                style={{ scrollbarWidth: 'none', padding: 14 }}
                css={{ '&::-webkit-scrollbar': { display: 'none' } }}
            >
                {/* question */}
                <Flex gap="12px" align="flex-start">
                    <Flex
                        align="center"
                        justify="center"
                        style={{
                            width: 44,
                            height: 44,
                            borderRadius: 11,
                            background: '#f7931a',
                            fontSize: 24,
                            fontWeight: 800,
                            color: '#fff',
                            flexShrink: 0,
                        }}
                    >
                        ₿
                    </Flex>
                    <Box flex="1">
                        <span
                            style={{
                                display: 'inline-block',
                                verticalAlign: 'middle',
                                marginRight: 8,
                                marginBottom: 2,
                                fontSize: 11.5,
                                fontWeight: 700,
                                color: C.green,
                                background: 'rgba(54,226,155,0.16)',
                                padding: '2px 8px',
                                borderRadius: 999,
                            }}
                        >
                            {D.status}
                        </span>
                        <span style={{ fontSize: 18, fontWeight: 800, color: C.textMain, lineHeight: 1.6 }}>
                            {D.question}
                        </span>
                    </Box>
                </Flex>

                {/* chart card */}
                <Box
                    mt="14px"
                    animation="ff-rise 0.45s cubic-bezier(0.16,1,0.3,1) both"
                    style={{ background: C.surface, border: `1px solid ${C.hairline}`, borderRadius: 16, padding: 12 }}
                >
                    <Chart />
                    <Flex gap="14px" mt="8px" justify="center">
                        {D.ranges.map((r) => (
                            <span
                                key={r}
                                style={{
                                    fontSize: 12.5,
                                    fontWeight: 700,
                                    color: r === D.activeRange ? C.purple : C.textFaint,
                                }}
                            >
                                {r}
                            </span>
                        ))}
                    </Flex>
                </Box>

                {/* markets */}
                <Box
                    mt="16px"
                    style={{
                        background: C.surface,
                        border: `1px solid ${C.hairline}`,
                        borderRadius: 16,
                        padding: '4px 14px 14px',
                    }}
                >
                    <span
                        style={{
                            fontSize: 16,
                            fontWeight: 800,
                            color: C.textMain,
                            display: 'block',
                            padding: '12px 0 2px',
                        }}
                    >
                        Markets
                    </span>
                    {D.markets.map((m, i) => (
                        <Box
                            key={m.id}
                            animation="ff-rise 0.4s cubic-bezier(0.16,1,0.3,1) both"
                            style={{ animationDelay: `${0.15 + i * 0.08}s` }}
                        >
                            <MarketRow market={m} demo={i === 0} />
                        </Box>
                    ))}
                    <Flex justify="center" mt="12px">
                        <span style={{ fontSize: 13, fontWeight: 700, color: C.textMuted }}>Show more</span>
                    </Flex>
                </Box>

                {/* info */}
                <Box
                    mt="16px"
                    style={{ background: C.surface, border: `1px solid ${C.hairline}`, borderRadius: 16, padding: 16 }}
                >
                    <Flex gap="22px" mb="14px" style={{ borderBottom: `1px solid ${C.hairline}`, paddingBottom: 10 }}>
                        <span style={{ fontSize: 14, color: C.textFaint }}>Holders</span>
                        <span style={{ fontSize: 14, color: C.textFaint }}>Trades</span>
                        <span
                            style={{
                                fontSize: 14,
                                fontWeight: 800,
                                color: C.textMain,
                                borderBottom: `2px solid ${C.textMain}`,
                                paddingBottom: 8,
                                marginBottom: -11,
                            }}
                        >
                            Info
                        </span>
                    </Flex>

                    <Flex gap="40px" mb="14px">
                        <Box>
                            <span style={{ fontSize: 12, color: C.textFaint, display: 'block' }}>Volume</span>
                            <span style={{ fontSize: 15, fontWeight: 800, color: C.textMain }}>{D.volume}</span>
                        </Box>
                        <Box>
                            <span style={{ fontSize: 12, color: C.textFaint, display: 'block' }}>Open Interest</span>
                            <span style={{ fontSize: 15, fontWeight: 800, color: C.textMain }}>{D.openInterest}</span>
                        </Box>
                    </Flex>

                    <Flex gap="8px" wrap="wrap" mb="14px">
                        {D.categories.map((cat) => (
                            <span
                                key={cat}
                                style={{
                                    fontSize: 12,
                                    color: C.textMuted,
                                    border: `1px solid ${C.hairline}`,
                                    borderRadius: 999,
                                    padding: '5px 11px',
                                }}
                            >
                                {cat}
                            </span>
                        ))}
                    </Flex>

                    <p style={{ fontSize: 13, color: C.textMuted, lineHeight: 1.5, margin: 0 }}>{D.description}</p>
                    <span style={{ fontSize: 13, fontWeight: 700, color: '#6aa3ff', display: 'block', marginTop: 10 }}>
                        Show more
                    </span>
                </Box>
                <Box style={{ height: 20 }} />
            </Box>
        </Flex>
    );
}

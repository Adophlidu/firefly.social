import { useRef } from 'react';

import { Box, Flex, styled } from '#/styled-system/jsx/index.js';

import { AMOUNT_INPUT_STYLE, C } from '#/fixtures/phonePreview/shared.js';

import { DEMO_TARGET } from '#/components/PhonePreview/demo/targets.js';
import { usePhoneApp } from '#/components/PhonePreview/state.js';
import { Keypad } from '#/components/PhonePreview/ui/Keypad.js';
import { Spinner } from '#/components/PhonePreview/ui/Spinner.js';
import { BottomSheet } from '#/components/PhonePreview/overlays/BottomSheet.js';

const AVAILABLE_USD = 234.56;
const QUICK_ADDS = [1, 20, 100] as const;

function StepButton({ kind, onClick }: { kind: 'minus' | 'plus'; onClick: () => void }) {
    return (
        <styled.button
            type="button"
            onClick={onClick}
            cursor="pointer"
            aria-label={kind}
            style={{
                width: 40,
                height: 40,
                borderRadius: 12,
                border: 'none',
                background: C.surfaceRaised,
                color: C.textMain,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
            }}
        >
            <svg
                width={18}
                height={18}
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2.4}
                strokeLinecap="round"
                aria-hidden
            >
                <path d="M5 12h14" />
                {kind === 'plus' && <path d="M12 5v14" />}
            </svg>
        </styled.button>
    );
}

/** Flow C2 — Buy/order sheet with built-in keypad. Buy Yes → order result. */
export function OrderConfirmSheet({ exiting }: { exiting?: boolean }) {
    const { state, dispatch } = usePhoneApp();
    // Keep the last draft while exiting so RESET/CONFIRM can clear state without
    // blanking the sheet mid slide-down.
    const draftSnap = useRef(state.orderDraft);
    if (!exiting && state.orderDraft) draftSnap.current = state.orderDraft;
    const draft = draftSnap.current;
    if (!draft) return null;

    const amount = Number(state.amountEdit) || 0;
    const sideColor = draft.side === 'Yes' ? C.green : C.red;
    const toWin = amount / (draft.priceCents / 100);

    const setAmount = (v: number) => dispatch({ type: 'SET_AMOUNT', value: String(Math.max(0, +v.toFixed(2))) });

    return (
        <BottomSheet
            title="Buy"
            exiting={exiting}
            tall
            headerRight={
                <Flex align="center" gap="4px" style={{ fontSize: 14, color: C.textMuted }}>
                    Market
                    <svg
                        width={13}
                        height={13}
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth={2}
                        aria-hidden
                    >
                        <path d="M8 4v14M8 18l-3-3M16 20V6M16 6l3 3" />
                    </svg>
                </Flex>
            }
        >
            {/* market question */}
            <Flex align="flex-start" gap="10px">
                <Flex
                    align="center"
                    justify="center"
                    style={{
                        width: 38,
                        height: 38,
                        borderRadius: 9,
                        background: '#f7931a',
                        fontSize: 20,
                        flexShrink: 0,
                    }}
                >
                    {draft.topicEmoji}
                </Flex>
                <Box flex="1" minW="0" style={{ fontSize: 15, fontWeight: 700, color: C.textMain, lineHeight: 1.4 }}>
                    {draft.question} {/* side pill flows at the end of the title */}
                    <span
                        style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 4,
                            verticalAlign: 'middle',
                            padding: '2px 8px',
                            borderRadius: 999,
                            background: draft.side === 'Yes' ? 'rgba(54,226,155,0.15)' : 'rgba(239,68,68,0.15)',
                            color: sideColor,
                            fontSize: 12.5,
                            fontWeight: 700,
                            whiteSpace: 'nowrap',
                        }}
                    >
                        {draft.side}
                        <svg
                            width={12}
                            height={12}
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth={2}
                            aria-hidden
                        >
                            <path d="M4 8h13l-3-3M20 16H7l3 3" />
                        </svg>
                    </span>
                </Box>
            </Flex>

            {/* big amount with steppers */}
            <Flex align="center" justify="space-between" mt="24px">
                <StepButton kind="minus" onClick={() => setAmount(amount - 1)} />
                <Flex direction="column" align="center">
                    <span
                        style={{
                            ...AMOUNT_INPUT_STYLE,
                            fontSize: 46,
                            color: amount ? C.textMain : C.textFaint,
                        }}
                    >
                        ${state.amountEdit || '0'}
                    </span>
                    <span style={{ fontSize: 13, color: C.textFaint, marginTop: 6 }}>${AVAILABLE_USD} available</span>
                </Flex>
                <StepButton kind="plus" onClick={() => setAmount(amount + 1)} />
            </Flex>

            {/* to win */}
            <Flex direction="column" align="center" mt="18px">
                <span style={{ fontSize: 16, fontWeight: 700, color: C.textMain }}>
                    To win <span style={{ color: C.green }}>${toWin.toFixed(2)}</span>
                </span>
                <span style={{ fontSize: 13, color: C.textFaint, marginTop: 2 }}>Avg. Price {draft.priceCents}¢</span>
            </Flex>

            <Box flex="1" style={{ minHeight: 10 }} />

            {/* quick adds */}
            <Flex gap="8px" mb="2px">
                {QUICK_ADDS.map((q) => (
                    <styled.button
                        key={q}
                        type="button"
                        onClick={() => setAmount(amount + q)}
                        cursor="pointer"
                        flex="1"
                        style={{
                            border: 'none',
                            background: C.surface,
                            color: C.textMain,
                            borderRadius: 999,
                            padding: '8px 0',
                            fontSize: 13.5,
                            fontWeight: 700,
                        }}
                    >
                        +${q}
                    </styled.button>
                ))}
                <styled.button
                    type="button"
                    onClick={() => setAmount(AVAILABLE_USD)}
                    cursor="pointer"
                    flex="1"
                    style={{
                        border: 'none',
                        background: C.surface,
                        color: C.textMain,
                        borderRadius: 999,
                        padding: '8px 0',
                        fontSize: 13.5,
                        fontWeight: 700,
                    }}
                >
                    Max
                </styled.button>
            </Flex>

            <Keypad />

            <styled.button
                type="button"
                disabled={state.submitting || amount <= 0 || amount > AVAILABLE_USD}
                onClick={() => dispatch({ type: 'START_SUBMIT' })}
                data-demo={DEMO_TARGET.orderPlace}
                cursor={state.submitting ? 'default' : 'pointer'}
                w="100%"
                mt="6px"
                style={{
                    border: 'none',
                    padding: '15px 0',
                    borderRadius: 999,
                    background: '#f4f4f5',
                    color: '#0a0a0a',
                    fontSize: 16,
                    fontWeight: 700,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    minHeight: 52,
                }}
            >
                {state.submitting ? (
                    <Spinner size={20} color="#0a0a0a" track="rgba(0,0,0,0.18)" />
                ) : (
                    `Buy ${draft.side}`
                )}
            </styled.button>
        </BottomSheet>
    );
}

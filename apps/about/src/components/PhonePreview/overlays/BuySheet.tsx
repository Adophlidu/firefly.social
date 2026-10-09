import { useRef } from 'react';

import { AMOUNT_INPUT_STYLE, C } from '#/fixtures/phonePreview/shared.js';
import { DEMO_TARGET } from '#/components/PhonePreview/demo/targets.js';
import { usePhoneApp } from '#/components/PhonePreview/state.js';
import { Keypad } from '#/components/PhonePreview/ui/Keypad.js';
import { Spinner } from '#/components/PhonePreview/ui/Spinner.js';
import { TokenChip } from '#/components/PhonePreview/ui/TokenChip.js';
import { BottomSheet } from '#/components/PhonePreview/overlays/BottomSheet.js';

/** Figma 1471:2829: token header, prominent amount, percentage shortcuts, keypad. */
export function BuySheet({ exiting }: { exiting?: boolean }) {
    const { state, dispatch } = usePhoneApp();
    const draftSnap = useRef(state.buyDraft);
    if (!exiting && state.buyDraft) draftSnap.current = state.buyDraft;
    const draft = draftSnap.current;
    if (!draft) return null;
    const amount = Number(state.amountEdit);
    const valid = Number.isFinite(amount) && amount > 0 && amount <= draft.pay.balance;
    return (
        <BottomSheet title={`Buy ${draft.receive.symbol}`} exiting={exiting} tall>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <TokenChip {...draft.receive} size={40} />
                <div>
                    <b style={{ fontSize: 15 }}>{draft.receive.symbol}</b>
                    <p style={{ fontSize: 12, color: C.textMuted, marginTop: 4 }}>Following a trade · {draft.venue}</p>
                </div>
            </div>
            <div
                style={{
                    flex: 1,
                    minHeight: 110,
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'center',
                    textAlign: 'center',
                }}
            >
                <span
                    style={{
                        ...AMOUNT_INPUT_STYLE,
                        fontSize: 54,
                        color: amount ? C.textMain : C.textFaint,
                    }}
                >
                    <span style={{ color: C.textFaint }}>$</span>
                    {state.amountEdit || '0'}
                </span>
                <span style={{ fontSize: 12, color: C.textMuted, marginTop: 12 }}>
                    ≈ {(amount * draft.rate).toLocaleString(undefined, { maximumFractionDigits: 4 })}{' '}
                    {draft.receive.symbol}
                </span>
            </div>
            <p
                style={{
                    fontSize: 12,
                    textAlign: 'center',
                    color: amount > draft.pay.balance ? C.red : C.textMuted,
                    marginBottom: 16,
                }}
            >
                ${draft.pay.balance.toFixed(2)} available
            </p>
            <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
                {[10, 25, 50, 100].map((p) => (
                    <button
                        key={p}
                        onClick={() =>
                            dispatch({ type: 'SET_AMOUNT', value: ((draft.pay.balance * p) / 100).toFixed(2) })
                        }
                        style={{
                            flex: 1,
                            borderRadius: 99,
                            background: C.surfaceRaised,
                            padding: '10px 0',
                            fontSize: 13,
                        }}
                    >
                        {p === 100 ? 'Max' : `${p}%`}
                    </button>
                ))}
            </div>
            <Keypad />
            <button
                className="phone-primary"
                style={{
                    background: '#f4f4f5',
                    color: '#0a0a0a',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    minHeight: 48,
                }}
                disabled={!valid || state.submitting}
                data-demo={DEMO_TARGET.swapReview}
                onClick={() => dispatch({ type: 'START_SUBMIT' })}
            >
                {state.submitting ? (
                    <Spinner size={20} color="#0a0a0a" track="rgba(0,0,0,0.18)" />
                ) : (
                    `Confirm buy${valid ? ` · $${amount.toFixed(2)}` : ''}`
                )}
            </button>
        </BottomSheet>
    );
}

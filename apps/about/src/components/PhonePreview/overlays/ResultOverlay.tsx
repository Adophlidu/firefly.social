import { Box, Flex } from '#/styled-system/jsx/index.js';

import { C } from '#/fixtures/phonePreview/shared.js';

import { predictionProceeds, usePhoneApp } from '#/components/PhonePreview/state.js';
import { Confetti } from '#/components/PhonePreview/ui/Confetti.js';
import { PixelCheck } from '#/components/PhonePreview/ui/PixelCheck.js';

/** Success result page with confetti, shown after a swap or order confirms. */
export function ResultOverlay({ kind, exiting }: { kind: 'swap' | 'order' | 'claim'; exiting?: boolean }) {
    const { state, dispatch } = usePhoneApp();
    const amount = Number(state.amountEdit) || 0;

    let title = 'Success';
    let detail = '';
    if (kind === 'swap' && state.buyDraft) {
        const { pay, receive, rate } = state.buyDraft;
        const got = (amount * rate).toLocaleString(undefined, { maximumFractionDigits: 4 });
        title = 'Trade successful';
        detail = `${amount.toLocaleString()} ${pay.symbol} → ${got} ${receive.symbol}`;
    } else if (kind === 'order' && state.orderDraft) {
        const { side, priceCents } = state.orderDraft;
        title = 'Order Placed';
        detail = `${side} · $${amount.toLocaleString()} @ ${priceCents}¢ on Polymarket`;
    }

    if (kind === 'claim') {
        title = 'Proceeds claimed';
        detail = `$${predictionProceeds(state).toFixed(2)} added to your wallet`;
    }

    return (
        <Flex
            direction="column"
            align="center"
            justify="center"
            position="absolute"
            animation={exiting ? 'ff-fade-out 0.24s ease both' : 'ff-fade-in 0.2s ease both'}
            // fill the screen below the status bar; clip so nothing spills past the
            // rounded bottom edge of the frame
            style={{
                top: 44,
                left: 0,
                right: 0,
                bottom: 0,
                overflow: 'hidden',
                padding: 32,
                zIndex: 50,
                background: C.bg,
            }}
        >
            {!exiting && <Confetti />}
            <Box
                animation="ff-check-pop 0.5s cubic-bezier(0.16,1,0.3,1) both"
                style={{ position: 'relative', zIndex: 10 }}
            >
                <PixelCheck size={84} />
            </Box>

            <span
                style={{
                    position: 'relative',
                    zIndex: 10,
                    marginTop: 22,
                    fontSize: 22,
                    fontWeight: 800,
                    color: C.textMain,
                    animation: 'ff-rise 0.4s ease 0.1s both',
                }}
            >
                {title}
            </span>
            <span
                style={{
                    position: 'relative',
                    zIndex: 10,
                    marginTop: 8,
                    fontSize: 14,
                    color: C.textMuted,
                    textAlign: 'center',
                    lineHeight: 1.4,
                    animation: 'ff-rise 0.4s ease 0.18s both',
                }}
            >
                {detail}
            </span>
            {kind !== 'order' && (
                <button
                    className="phone-primary"
                    data-demo="share-result"
                    onClick={() => dispatch({ type: 'OPEN_SHARE', kind: kind === 'claim' ? 'prediction' : 'swap' })}
                >
                    {kind === 'claim' ? 'Share your earnings' : 'Share trade'}
                </button>
            )}
        </Flex>
    );
}

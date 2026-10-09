import { Box, Flex, styled } from '#/styled-system/jsx/index.js';

import { C } from '#/fixtures/phonePreview/shared.js';

import { DEMO_TARGET } from '#/components/PhonePreview/demo/targets.js';
import { predictionProceeds, usePhoneApp } from '#/components/PhonePreview/state.js';
import { PixelCheck } from '#/components/PhonePreview/ui/PixelCheck.js';
import { Spinner } from '#/components/PhonePreview/ui/Spinner.js';

/** Flow C4 — claim confirmation modal. "Claim proceeds" processes, then advances. */
export function ClaimConfirmOverlay({ exiting }: { exiting?: boolean }) {
    const { state, dispatch } = usePhoneApp();
    const claiming = state.claiming;

    return (
        <Box
            position="absolute"
            inset="0"
            animation={exiting ? 'ff-fade-out 0.24s ease both' : 'ff-fade-in 0.2s ease both'}
            style={{ zIndex: 50 }}
        >
            <Box
                position="absolute"
                inset="0"
                onClick={() => !claiming && dispatch({ type: 'CLOSE_OVERLAY' })}
                style={{ background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(2px)' }}
            />
            <Flex align="center" justify="center" h="100%" style={{ padding: 20, position: 'relative' }}>
                <Flex
                    direction="column"
                    align="center"
                    animation={
                        exiting
                            ? 'ff-modal-out 0.24s cubic-bezier(0.4,0,1,1) both'
                            : 'ff-modal-in 0.4s cubic-bezier(0.16,1,0.3,1) both'
                    }
                    style={{
                        width: '100%',
                        maxWidth: 380,
                        background: C.surfaceSolid,
                        borderRadius: 26,
                        padding: '26px 22px 22px',
                        border: `1px solid ${C.hairline}`,
                    }}
                >
                    <Box animation="ff-check-pop 0.5s cubic-bezier(0.16,1,0.3,1) 0.15s both">
                        <PixelCheck size={64} />
                    </Box>

                    <span style={{ fontSize: 20, fontWeight: 800, color: C.textMain, marginTop: 16 }}>You won</span>
                    <span style={{ fontSize: 24, fontWeight: 800, color: C.green, marginTop: 4 }}>
                        $
                        {predictionProceeds(state).toLocaleString(undefined, {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                        })}
                    </span>
                    <span style={{ fontSize: 13.5, color: C.textFaint, marginTop: 8, textAlign: 'center' }}>
                        Market resolved · Your position won
                    </span>

                    <styled.button
                        type="button"
                        disabled={claiming}
                        onClick={() => dispatch({ type: 'START_CLAIM' })}
                        data-demo={DEMO_TARGET.claimProceeds}
                        cursor={claiming ? 'default' : 'pointer'}
                        w="100%"
                        mt="22px"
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
                        {claiming ? <Spinner size={20} color="#0a0a0a" track="rgba(0,0,0,0.18)" /> : 'Claim proceeds'}
                    </styled.button>
                </Flex>
            </Flex>
        </Box>
    );
}

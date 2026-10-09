import { useEffect, useRef, useState } from 'react';

import { styled } from '#/styled-system/jsx/index.js';

import { C } from '#/fixtures/phonePreview/shared.js';
import { FLOW_C } from '#/fixtures/phonePreview/flowC.js';

import { DEMO_TARGET } from '#/components/PhonePreview/demo/targets.js';
import { usePhoneApp } from '#/components/PhonePreview/state.js';

/**
 * Green rewards banner — the claim entrance. Hidden until `rewardBannerShown`
 * flips on (a beat after an order), then slides in; tapping opens the claim
 * modal and the banner slides back out at the same time (Flow C4).
 */
export function RewardBanner({ tight = false }: { tight?: boolean } = {}) {
    const { state, dispatch } = usePhoneApp();
    const shown = state.rewardBannerShown;
    const [render, setRender] = useState(shown);
    const [exiting, setExiting] = useState(false);
    const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

    useEffect(() => {
        if (shown) {
            clearTimeout(timer.current);
            setRender(true);
            setExiting(false);
        } else if (render) {
            setExiting(true);
            timer.current = setTimeout(() => setRender(false), 280);
        }
        return () => clearTimeout(timer.current);
    }, [shown, render]);

    if (!render) return null;

    return (
        <styled.button
            type="button"
            onClick={() => dispatch({ type: 'OPEN_CLAIM_CONFIRM' })}
            data-demo={DEMO_TARGET.rewardBanner}
            cursor="pointer"
            w="100%"
            textAlign="left"
            animation={
                exiting
                    ? 'ff-banner-out 0.26s cubic-bezier(0.4,0,1,1) both'
                    : 'ff-banner-in 0.32s cubic-bezier(0.16,1,0.3,1) both'
            }
            style={{
                border: 'none',
                padding: '11px 16px',
                fontSize: 13.5,
                fontWeight: 700,
                background: C.green,
                color: '#04150d',
                // cancel the flex gap below so it sits flush against the feed
                // content that follows
                ...(tight ? { marginBottom: -14 } : {}),
            }}
        >
            {FLOW_C.rewardBanner.idle}
        </styled.button>
    );
}

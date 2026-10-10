import { useState } from 'react';

import { BottomSheet } from '#/components/PhonePreview/overlays/BottomSheet.js';
import { usePhoneApp } from '#/components/PhonePreview/state.js';
import { ShareCard } from '#/components/PhonePreview/ui/SharedPost.js';
import { Spinner } from '#/components/PhonePreview/ui/Spinner.js';

export function ShareOverlay({ exiting }: { exiting?: boolean }) {
    const { state, dispatch } = usePhoneApp();
    const [text, setText] = useState(
        state.shareKind === 'prediction'
            ? 'Okay @lunapark, you get this one. Claimed my little BTC win — coffee’s on me next time.'
            : 'Saw @danielw’s trade over breakfast and scooped a little DOGE too. Much wow. Now actually putting my phone down.',
    );
    const submitting = state.submitting;
    return (
        <BottomSheet title="Compose" exiting={exiting}>
            <textarea
                aria-label="Post text"
                value={text}
                maxLength={280}
                rows={4}
                onChange={(e) => setText(e.target.value)}
                disabled={submitting}
            />
            <ShareCard kind={state.shareKind} />
            <button
                className="phone-primary"
                style={{
                    marginTop: 10,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    minHeight: 48,
                }}
                disabled={!text.trim() || submitting}
                data-demo="publish-post"
                onClick={() => dispatch({ type: 'PUBLISH_POST', text: text.trim() })}
            >
                {submitting ? <Spinner size={20} color="#181321" track="rgba(24,19,33,0.18)" /> : 'Post'}
            </button>
        </BottomSheet>
    );
}

import { HeartIcon } from '@dimensiondev/icons/HeartIcon';
import { useEffect, useState } from 'react';

import { type PhoneAppState, predictionProceeds, usePhoneApp } from '#/components/PhonePreview/state.js';
import { AuthorRow } from '#/components/PhonePreview/ui/AuthorRow.js';
import { CURRENT_USER } from '#/fixtures/phonePreview/shared.js';

export function ShareCard({ kind, snapshot }: { kind: 'prediction' | 'swap'; snapshot?: PhoneAppState['sharedPost'] }) {
    const context = usePhoneApp();
    const state = snapshot ?? context.state;
    return (
        <div className="share-card">
            <small>FIREFLY / {kind === 'prediction' ? 'PREDICTION EARNINGS' : 'TRADE CONFIRMED'}</small>
            <strong>
                {kind === 'prediction'
                    ? `+$${(predictionProceeds(state) - Number(state.amountEdit)).toFixed(2)}`
                    : `${(Number(state.amountEdit) * (state.buyDraft?.rate ?? 0)).toLocaleString(undefined, { maximumFractionDigits: 4 })} ${state.buyDraft?.receive.symbol}`}
            </strong>
            <p>
                {kind === 'prediction'
                    ? state.orderDraft?.question
                    : `${state.amountEdit} ${state.buyDraft?.pay.symbol} → ${state.buyDraft?.receive.symbol}`}
            </p>
            <small>{kind === 'prediction' ? 'Net profit · Position settled' : 'Discovered in my timeline'}</small>
        </div>
    );
}

/** Other people's likes trickle in to this total (see the ramp-up effect below).
 * Different per share kind so two different posts don't land on the same number. */
export const AUTO_LIKE_TARGET_BY_KIND: Record<'prediction' | 'swap', number> = {
    prediction: 9,
    swap: 5,
};
/** Delay before the first auto-like, and the (randomized) gap between the rest. */
const AUTO_LIKE_FIRST_DELAY = 320;
const AUTO_LIKE_MIN_GAP = 260;
const AUTO_LIKE_MAX_GAP = 420;

/**
 * `autoLikes`/`pulse` are normally owned internally (home-feed usage). The
 * post detail page passes them in instead so the like ramp can stay in sync
 * with comments arriving on the same timeline (see PostDetailOverlay).
 */
export function SharedPost({
    autoLikes: controlledLikes,
    pulse: controlledPulse,
    snapshot,
}: {
    autoLikes?: number;
    pulse?: number;
    /** Keep rendering through an exit even if app state already cleared the post. */
    snapshot?: PhoneAppState['sharedPost'];
} = {}) {
    const { state } = usePhoneApp();
    const sharedPost = snapshot ?? state.sharedPost;
    const controlled = controlledLikes !== undefined;
    const [internalLikes, setInternalLikes] = useState(0);
    const [internalPulse, setInternalPulse] = useState(0);
    const [liked, setLiked] = useState(false);
    // Bumped on every manual like click and used (together with the auto-like
    // pulse) as a `key` so the heart icon remounts and its pop animation
    // replays each time.
    const [clickBump, setClickBump] = useState(0);

    useEffect(() => {
        if (controlled) return; // the parent drives the timeline instead
        setInternalLikes(0);
        setInternalPulse(0);
        setLiked(false);
        setClickBump(0);
        if (!sharedPost) return;
        const target = AUTO_LIKE_TARGET_BY_KIND[sharedPost.kind];
        let cancelled = false;
        let count = 0;
        let timer: ReturnType<typeof setTimeout>;
        // Likes trickle in one at a time rather than jumping straight to the
        // total, so the post feels like it's being discovered in real time.
        const tick = () => {
            if (cancelled) return;
            count += 1;
            setInternalLikes(count);
            setInternalPulse((p) => p + 1);
            if (count < target)
                timer = setTimeout(tick, AUTO_LIKE_MIN_GAP + Math.random() * (AUTO_LIKE_MAX_GAP - AUTO_LIKE_MIN_GAP));
        };
        timer = setTimeout(tick, AUTO_LIKE_FIRST_DELAY);
        return () => {
            cancelled = true;
            clearTimeout(timer);
        };
    }, [sharedPost, controlled]);

    if (!sharedPost) return null;

    const autoLikes = controlled ? controlledLikes! : internalLikes;
    const autoPulse = controlled ? controlledPulse! : internalPulse;
    const showPulse = autoPulse > 0 || clickBump > 0;

    return (
        <article className="social-post" aria-label="Your shared post">
            <AuthorRow author={CURRENT_USER} timestamp="now" />
            <p style={{ fontSize: 14, lineHeight: 1.5, marginTop: 12 }}>{sharedPost.text}</p>
            <ShareCard kind={sharedPost.kind} snapshot={sharedPost} />
            <div aria-live="polite" style={{ fontSize: 12, color: '#9ca5ad', display: 'flex', alignItems: 'center' }}>
                <button
                    aria-label="Like your post"
                    aria-pressed={liked}
                    onClick={() => {
                        setLiked((v) => !v);
                        setClickBump((c) => c + 1);
                    }}
                    style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6,
                        color: liked ? '#ed88ba' : 'inherit',
                    }}
                >
                    <span key={`${autoPulse}-${clickBump}`} className={showPulse ? 'heart-pulse' : undefined}>
                        <HeartIcon width={17} height={17} />
                    </span>{' '}
                    {autoLikes + Number(liked)}
                </button>
            </div>
        </article>
    );
}

'use client';

import { CheckCircleIcon } from '@dimensiondev/icons/CheckCircleIcon';
import { ActionButton } from '@dimensiondev/ui/ActionButton';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { Trans, useLingui } from '@lingui/react/macro';
import { memo, useEffect, useId, useRef } from 'react';

import { CHAT_GATE_CARD_CLASS_NAME, ChatInviteCodeModal } from '#/components/ChatInviteCodeModal.js';
import { isValidAiRedeemCode, normalizeAiRedeemCode } from '#/helpers/aiQuota.js';
import { useRedeemAiCode } from '#/hooks/useRedeemAiCode.js';

interface ChatRedeemCodeFromUrlProps {
    /** The raw `?code=` value from the link. */
    code: string;
    hasAccess: boolean;
    /** Leaves this flow; the gate then shows the chat or the invite code modal. */
    onDone: () => void;
}

/** Redeems the invite code of a `/chat?code=` link, then offers to start chatting or falls back to manual entry. */
export const ChatRedeemCodeFromUrl = memo(function ChatRedeemCodeFromUrl({
    code,
    hasAccess,
    onDone,
}: ChatRedeemCodeFromUrlProps) {
    const { t } = useLingui();
    const titleId = useId();
    const normalizedCode = normalizeAiRedeemCode(code);
    const isValid = isValidAiRedeemCode(normalizedCode);
    const [{ value: outcome }, redeemCode] = useRedeemAiCode({ silent: true });
    // Redeem once, also under StrictMode's double effect.
    const startedRef = useRef(false);

    useEffect(() => {
        if (!isValid || startedRef.current) return;
        startedRef.current = true;
        void redeemCode(normalizedCode);
    }, [isValid, normalizedCode, redeemCode]);

    if (!isValid || (outcome && !outcome.ok)) {
        return (
            <ChatInviteCodeModal
                notice={outcome && !outcome.ok ? outcome.message : t`The invite code in this link is not valid.`}
                onRedeemed={onDone}
                onSkip={hasAccess ? onDone : undefined}
            />
        );
    }

    if (!outcome) {
        return (
            <div role="status" aria-busy className={CHAT_GATE_CARD_CLASS_NAME}>
                <LoadingIcon size="lg" className="mx-auto text-[#9333ea]" />
                <p className="mt-4 text-sm font-medium text-second">
                    <Trans>Redeeming your invite code...</Trans>
                </p>
            </div>
        );
    }

    return (
        <div role="dialog" aria-labelledby={titleId} className={CHAT_GATE_CARD_CLASS_NAME}>
            <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-success/10 text-success">
                <CheckCircleIcon width={28} height={28} aria-hidden />
            </div>
            <h2 id={titleId} className="mt-4 text-2xl font-bold leading-8 tracking-[-0.6px] text-main">
                {outcome.result.alreadyRedeemed ? (
                    <Trans>Code already redeemed</Trans>
                ) : (
                    <Trans>Invite code redeemed</Trans>
                )}
            </h2>
            <p className="mx-auto mt-2 max-w-[340px] text-sm font-medium leading-[22.75px] text-second">
                <Trans>Firefly AI is ready. Ask about tokens, wallets and on-chain activity.</Trans>
            </p>
            <ActionButton className="mt-6" onClick={onDone}>
                <Trans>Start chatting</Trans>
            </ActionButton>
        </div>
    );
});

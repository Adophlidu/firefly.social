'use client';

import { ChevronRightIcon } from '@dimensiondev/icons/ChevronRightIcon';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { Modal } from '@dimensiondev/ui/Modal';
import { cn } from '@dimensiondev/utils/cn';
import { Trans, useLingui } from '@lingui/react/macro';
import { type FormEvent, memo, type ReactNode, useEffect, useState } from 'react';

import {
    AI_REDEEM_CODE_LENGTH,
    type AiQuota,
    isValidAiRedeemCode,
    normalizeAiRedeemCode,
    resolveAiQuotaUsage,
} from '#/helpers/aiQuota.js';
import { enqueueInfoMessage, enqueueSuccessMessage } from '#/helpers/enqueueMessage.js';
import { invalidateAiQuota, useAiQuota } from '#/hooks/useChatAccess.js';
import { useRedeemAiCode } from '#/hooks/useRedeemAiCode.js';

interface ChatSettingsModalProps {
    open: boolean;
    onClose: () => void;
    onOpenCredentials: () => void;
}

function Section({ title, children }: { title: ReactNode; children: ReactNode }) {
    return (
        <section className="flex flex-col gap-3">
            <h3 className="text-sm font-bold text-main">{title}</h3>
            {children}
        </section>
    );
}

const AiUsage = memo(function AiUsage({ quota }: { quota: AiQuota }) {
    const { used, total, remaining, usedPercent, overdrawn } = resolveAiQuotaUsage(quota);
    const usedText = used.toLocaleString();
    const totalText = total.toLocaleString();
    const remainingText = (overdrawn ? -remaining : remaining).toLocaleString();

    return (
        <div className="flex flex-col gap-2 rounded-xl bg-lightBg p-4">
            <div className="flex items-baseline justify-between gap-2 text-sm">
                <span className="font-medium text-second">
                    <Trans>Used</Trans>
                </span>
                <span className="font-bold text-main">
                    {usedText} / {totalText}
                </span>
            </div>
            <div
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={usedPercent}
                className="h-2 w-full overflow-hidden rounded-full bg-line"
            >
                <div
                    className={cn(
                        'h-full rounded-full',
                        overdrawn ? 'bg-danger' : 'bg-[linear-gradient(90deg,#9333ea,#4f46e5)]',
                    )}
                    style={{ width: `${usedPercent}%` }}
                />
            </div>
            <p className={cn('text-xs font-medium', overdrawn ? 'text-danger' : 'text-second')}>
                {overdrawn ? <Trans>Over quota by {remainingText}</Trans> : <Trans>{remainingText} remaining</Trans>}
            </p>
        </div>
    );
});

const RedeemCodeForm = memo(function RedeemCodeForm() {
    const { t } = useLingui();
    const [code, setCode] = useState('');
    const normalizedCode = normalizeAiRedeemCode(code);
    const [{ loading }, redeem] = useRedeemAiCode();
    const disabled = !isValidAiRedeemCode(normalizedCode) || loading;

    const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (disabled) return;
        const result = await redeem(normalizedCode);
        if (!result) return;
        setCode('');
        if (result.alreadyRedeemed) enqueueInfoMessage(t`You have already redeemed this invite code.`);
        else enqueueSuccessMessage(t`Invite code redeemed.`);
    };

    return (
        <form className="flex items-center gap-2" onSubmit={(event) => void handleSubmit(event)}>
            <input
                value={code}
                maxLength={AI_REDEEM_CODE_LENGTH}
                autoComplete="off"
                autoCapitalize="off"
                spellCheck={false}
                aria-label={t`Invite code`}
                placeholder={t`Enter invite code here`}
                className="h-10 min-w-0 flex-1 rounded-xl border border-line bg-transparent px-3 text-sm tracking-[0.7px] text-main outline-none placeholder:text-third focus:border-[#a855f7] focus:ring-0"
                onChange={(event) => setCode(event.target.value.toUpperCase())}
            />
            <button
                type="submit"
                disabled={disabled}
                className="flex h-10 shrink-0 items-center justify-center gap-2 rounded-xl bg-main px-4 text-sm font-bold text-primaryBottom disabled:cursor-not-allowed disabled:opacity-50"
            >
                {loading ? <LoadingIcon size="sm" /> : null}
                <Trans>Redeem</Trans>
            </button>
        </form>
    );
});

/**
 * Host-side chat settings: AI usage, invite code redemption and the entry to the
 * API key manager. Rendered next to the chat iframe, like ChatCredentialsModal.
 */
export const ChatSettingsModal = memo(function ChatSettingsModal({
    open,
    onClose,
    onOpenCredentials,
}: ChatSettingsModalProps) {
    const { data, error, isLoading, refetch } = useAiQuota();

    useEffect(() => {
        if (open) void invalidateAiQuota();
    }, [open]);

    return (
        <Modal
            open={open}
            onClose={onClose}
            title={<Trans>Settings</Trans>}
            enableClose
            size="sm"
            className="max-w-[calc(100vw-32px)]"
        >
            <div className="flex flex-col gap-6">
                <Section title={<Trans>AI usage</Trans>}>
                    {data ? (
                        <AiUsage quota={data} />
                    ) : isLoading ? (
                        <div className="flex items-center justify-center py-6">
                            <LoadingIcon size="lg" className="text-second" />
                        </div>
                    ) : error ? (
                        <div className="flex items-center justify-between gap-2 text-sm">
                            <span className="text-danger">
                                <Trans>Failed to load AI usage.</Trans>
                            </span>
                            <button type="button" className="font-bold text-main" onClick={() => void refetch()}>
                                <Trans>Retry</Trans>
                            </button>
                        </div>
                    ) : null}
                </Section>

                <Section title={<Trans>Redeem invite code</Trans>}>
                    <RedeemCodeForm />
                </Section>

                <Section title={<Trans>API keys</Trans>}>
                    <button
                        type="button"
                        className="flex items-center justify-between gap-2 rounded-xl bg-lightBg px-4 py-3 text-sm font-medium text-main"
                        onClick={onOpenCredentials}
                    >
                        <Trans>Manage connected API keys</Trans>
                        <ChevronRightIcon width={16} height={16} className="text-second" aria-hidden />
                    </button>
                </Section>
            </div>
        </Modal>
    );
});

'use client';

import { ArrowUpRightIcon } from '@dimensiondev/icons/ArrowUpRightIcon';
import { ChartBarIcon } from '@dimensiondev/icons/ChartBarIcon';
import { KeyIcon } from '@dimensiondev/icons/KeyIcon';
import { ActionButton } from '@dimensiondev/ui/ActionButton';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { Modal } from '@dimensiondev/ui/Modal';
import { cn } from '@dimensiondev/utils/cn';
import { Trans } from '@lingui/react/macro';
import { memo, type ReactNode, useEffect, useState } from 'react';

import { ChatRedeemCodeModal } from '#/components/ChatRedeemCodeModal.js';
import { type AiQuota, resolveAiQuotaRemaining } from '#/helpers/aiQuota.js';
import { invalidateAiQuota, useAiQuota } from '#/hooks/useChatAccess.js';

interface ChatSettingsModalProps {
    open: boolean;
    onClose: () => void;
    onOpenCredentials: () => void;
}

const navItemClassName =
    'flex h-10 shrink-0 items-center gap-3 rounded-lg px-3 text-left text-medium font-medium text-main hover:bg-lightBg';

/** A settings line: label (and optional description) on the left, value or control on the right. */
function SettingsRow({
    label,
    description,
    children,
}: {
    label: ReactNode;
    description?: ReactNode;
    children: ReactNode;
}) {
    return (
        <div className="flex items-center justify-between gap-4 py-4">
            <div className="flex min-w-0 flex-col gap-1">
                <span className="text-medium text-main">{label}</span>
                {description ? <span className="text-sm text-second">{description}</span> : null}
            </div>
            <div className="flex shrink-0 items-center">{children}</div>
        </div>
    );
}

const UsageRemaining = memo(function UsageRemaining({ quota }: { quota: AiQuota }) {
    const { remainingPercent, limitReached } = resolveAiQuotaRemaining(quota);

    return (
        <SettingsRow
            label={<Trans>Usage remaining</Trans>}
            description={
                limitReached ? <Trans>Usage limit reached. Redeem an invite code to keep chatting.</Trans> : null
            }
        >
            <div className="flex items-center gap-3">
                <div
                    role="progressbar"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={remainingPercent}
                    className="hidden h-1.5 w-24 overflow-hidden rounded-full bg-line sm:block"
                >
                    <div
                        className={cn('h-full rounded-full', limitReached ? 'bg-danger' : 'bg-main')}
                        style={{ width: `${remainingPercent}%` }}
                    />
                </div>
                <span className={cn('w-10 text-right text-medium', limitReached ? 'text-danger' : 'text-second')}>
                    {remainingPercent}%
                </span>
            </div>
        </SettingsRow>
    );
});

/**
 * Host-side chat settings, rendered next to the chat iframe like ChatCredentialsModal:
 * a section nav on the left and that section's rows on the right.
 */
export const ChatSettingsModal = memo(function ChatSettingsModal({
    open,
    onClose,
    onOpenCredentials,
}: ChatSettingsModalProps) {
    const { data, error, isLoading, refetch } = useAiQuota();
    const [isRedeemOpen, setIsRedeemOpen] = useState(false);

    useEffect(() => {
        if (open) void invalidateAiQuota();
    }, [open]);

    return (
        <>
            <Modal
                open={open}
                onClose={onClose}
                title={<Trans>Settings</Trans>}
                enableClose
                className="w-[720px] max-w-[calc(100vw-32px)]"
                panelClassName="p-0"
            >
                <div className="flex flex-col border-t border-line text-left md:h-[440px] md:flex-row">
                    <nav className="flex shrink-0 gap-1 overflow-x-auto border-b border-line p-3 md:w-52 md:flex-col md:border-b-0 md:border-r">
                        <span className="hidden px-3 pb-1 pt-2 text-sm text-second md:block">
                            <Trans>Firefly AI</Trans>
                        </span>
                        <button type="button" aria-current="page" className={cn(navItemClassName, 'bg-lightBg')}>
                            <ChartBarIcon width={18} height={18} aria-hidden />
                            <Trans>Usage</Trans>
                        </button>
                        <button type="button" className={navItemClassName} onClick={onOpenCredentials}>
                            <KeyIcon width={18} height={18} aria-hidden />
                            <span className="flex-1">
                                <Trans>API keys</Trans>
                            </span>
                            <ArrowUpRightIcon width={16} height={16} className="text-second" aria-hidden />
                        </button>
                    </nav>

                    <section className="min-w-0 flex-1 overflow-y-auto px-6 py-5">
                        <h3 className="text-base font-bold text-main">
                            <Trans>Usage</Trans>
                        </h3>
                        <div className="flex flex-col divide-y divide-line">
                            {data ? (
                                <UsageRemaining quota={data} />
                            ) : isLoading ? (
                                <div className="flex items-center justify-center py-6">
                                    <LoadingIcon size="lg" className="text-second" />
                                </div>
                            ) : error ? (
                                <SettingsRow label={<Trans>Failed to load AI usage.</Trans>}>
                                    <ActionButton size="sm" variant="secondary" onClick={() => void refetch()}>
                                        <Trans>Retry</Trans>
                                    </ActionButton>
                                </SettingsRow>
                            ) : null}
                            <SettingsRow
                                label={<Trans>Invite code</Trans>}
                                description={<Trans>Redeem an invite code to add more AI usage.</Trans>}
                            >
                                <ActionButton size="sm" variant="secondary" onClick={() => setIsRedeemOpen(true)}>
                                    <Trans>Redeem</Trans>
                                </ActionButton>
                            </SettingsRow>
                        </div>
                    </section>
                </div>
            </Modal>
            <ChatRedeemCodeModal open={isRedeemOpen} onClose={() => setIsRedeemOpen(false)} />
        </>
    );
});

'use client';

import { ArchiveIcon } from '@dimensiondev/icons/ArchiveIcon';
import { ChartBarIcon } from '@dimensiondev/icons/ChartBarIcon';
import { ChevronLeftIcon } from '@dimensiondev/icons/ChevronLeftIcon';
import { KeyIcon } from '@dimensiondev/icons/KeyIcon';
import { LightbulbIcon } from '@dimensiondev/icons/LightbulbIcon';
import { SendIcon } from '@dimensiondev/icons/SendIcon';
import { ActionButton } from '@dimensiondev/ui/ActionButton';
import { IconButton } from '@dimensiondev/ui/IconButton';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { Modal } from '@dimensiondev/ui/Modal';
import { cn } from '@dimensiondev/utils/cn';
import { Trans, useLingui } from '@lingui/react/macro';
import { memo, type ReactNode, useEffect, useState } from 'react';

import { ChatArchivedSessions } from '#/components/ChatArchivedSessions.js';
import { ChatCredentialsPanel } from '#/components/ChatCredentialsPanel.js';
import { ChatMemorySettings } from '#/components/ChatMemorySettings.js';
import { ChatRedeemCodeModal } from '#/components/ChatRedeemCodeModal.js';
import { ChatTelegramSettings } from '#/components/ChatTelegramSettings.js';
import { type AiQuota, resolveAiQuotaRemaining } from '#/helpers/aiQuota.js';
import { invalidateAiQuota, useAiQuota } from '#/hooks/useChatAccess.js';

interface ChatSettingsModalProps {
    open: boolean;
    onClose: () => void;
    activeSessionId: string | null;
    onOpenSession: (sessionId: string) => void;
    onDeleteSession: (sessionId: string) => void;
}

type SettingsSection = 'usage' | 'memory' | 'telegram' | 'api-keys' | 'archived';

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
    activeSessionId,
    onOpenSession,
    onDeleteSession,
}: ChatSettingsModalProps) {
    const { t } = useLingui();
    const { data, error, isLoading, refetch } = useAiQuota();
    const [isRedeemOpen, setIsRedeemOpen] = useState(false);
    const [section, setSection] = useState<SettingsSection>('usage');

    useEffect(() => {
        if (!open) return;
        setSection('usage');
        void invalidateAiQuota();
    }, [open]);

    const navItems = [
        { id: 'usage', icon: ChartBarIcon, label: <Trans>Usage</Trans> },
        { id: 'memory', icon: LightbulbIcon, label: <Trans>Memory</Trans> },
        { id: 'telegram', icon: SendIcon, label: <Trans>Telegram</Trans> },
        { id: 'api-keys', icon: KeyIcon, label: <Trans>API keys</Trans> },
        { id: 'archived', icon: ArchiveIcon, label: <Trans>Archived chats</Trans> },
    ] as const;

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
                        {navItems.map(({ id, icon: Icon, label }) => (
                            <button
                                key={id}
                                type="button"
                                aria-current={section === id ? 'page' : undefined}
                                className={cn(navItemClassName, { 'bg-lightBg': section === id })}
                                onClick={() => setSection(id)}
                            >
                                <Icon width={18} height={18} aria-hidden />
                                {label}
                            </button>
                        ))}
                    </nav>

                    {section === 'archived' ? (
                        <section className="min-w-0 flex-1 overflow-y-auto px-6 py-5">
                            <h3 className="text-base font-bold text-main">
                                <Trans>Archived chats</Trans>
                            </h3>
                            <ChatArchivedSessions
                                enabled={open}
                                activeSessionId={activeSessionId}
                                onSelect={onOpenSession}
                                onDelete={onDeleteSession}
                            />
                        </section>
                    ) : section === 'memory' ? (
                        <section className="min-w-0 flex-1 overflow-y-auto px-6 py-5">
                            <ChatMemorySettings />
                        </section>
                    ) : section === 'telegram' ? (
                        <section className="min-w-0 flex-1 overflow-y-auto px-6 py-5">
                            <ChatTelegramSettings />
                        </section>
                    ) : section === 'api-keys' ? (
                        <section className="flex min-w-0 flex-1 flex-col overflow-y-auto px-6 py-5">
                            <ChatCredentialsPanel
                                active={open}
                                bodyClassName="mt-3 flex flex-col"
                                renderHeader={({ title, onBack }) => (
                                    <div className="flex items-center gap-2">
                                        {onBack ? (
                                            <IconButton
                                                icon={ChevronLeftIcon}
                                                label={t`Back`}
                                                className="-ml-1.5 text-main"
                                                onClick={onBack}
                                            />
                                        ) : null}
                                        <h3 className="text-base font-bold text-main">{title}</h3>
                                    </div>
                                )}
                            />
                        </section>
                    ) : (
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
                    )}
                </div>
            </Modal>
            <ChatRedeemCodeModal open={isRedeemOpen} onClose={() => setIsRedeemOpen(false)} />
        </>
    );
});

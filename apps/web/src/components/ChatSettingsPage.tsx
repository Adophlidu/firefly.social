'use client';

import { useRouter } from '@bprogress/next';
import { IS_PRODUCTION } from '@dimensiondev/constants';
import { Locale, type ThemeMode } from '@dimensiondev/enums';
import { useChatPreferences } from '@dimensiondev/hooks/useChatPreferences';
import { useInterval } from '@dimensiondev/hooks/useInterval';
import { ArrowLeftIcon } from '@dimensiondev/icons/ArrowLeftIcon';
import { BrainIcon } from '@dimensiondev/icons/BrainIcon';
import { DesktopIcon } from '@dimensiondev/icons/DesktopIcon';
import { DocumentTextIcon } from '@dimensiondev/icons/DocumentTextIcon';
import { GaugeIcon } from '@dimensiondev/icons/GaugeIcon';
import { LinkIcon } from '@dimensiondev/icons/LinkIcon';
import { LockIcon } from '@dimensiondev/icons/LockIcon';
import { PaletteIcon } from '@dimensiondev/icons/PaletteIcon';
import { RefreshIcon } from '@dimensiondev/icons/RefreshIcon';
import { SearchIcon } from '@dimensiondev/icons/SearchIcon';
import { SettingsIcon } from '@dimensiondev/icons/SettingsIcon';
import { ActionButton } from '@dimensiondev/ui/ActionButton';
import { IconButton } from '@dimensiondev/ui/IconButton';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { NoResultsFallback } from '@dimensiondev/ui/NoResultsFallback';
import { SearchInput } from '@dimensiondev/ui/SearchInput';
import { Switch } from '@dimensiondev/ui/Switch';
import {
    type ChatReplyActivity,
    type ChatResponseFormat,
    writeChatPreferences,
} from '@dimensiondev/utils/chatPreferences';
import { cn } from '@dimensiondev/utils/cn';
import { formatRelativeTime } from '@dimensiondev/utils/formatRelativeTime';
import { getEnumAsArray } from '@dimensiondev/utils/getEnumAsArray';
import { formatCompactCount } from '@dimensiondev/utils/nFormatter';
import { plural } from '@lingui/core/macro';
import { Trans, useLingui } from '@lingui/react/macro';
import { useQueryClient } from '@tanstack/react-query';
import { memo, useEffect, useState } from 'react';

import { changeCookies } from '#/actions/changeCookies.js';
import { ChatAppearanceSettings } from '#/components/ChatAppearanceSettings.js';
import { ChatArchivedSessions } from '#/components/ChatArchivedSessions.js';
import { ChatComputerSettings } from '#/components/ChatComputerSettings.js';
import { ChatConnectionsSettings } from '#/components/ChatConnectionsSettings.js';
import { ChatMemorySettings } from '#/components/ChatMemorySettings.js';
import { ChatRedeemCodeSettings } from '#/components/ChatRedeemCodeSettings.js';
import { ChatSettingsPanel } from '#/components/ChatSettingsPanel.js';
import { ChatSettingsRow } from '#/components/ChatSettingsRow.js';
import { SettingsSelect } from '#/components/ChatSettingsSelect.js';
import { ChatSharedLinks } from '#/components/ChatSharedLinks.js';
import { ChatSkillsSettings } from '#/components/ChatSkillsSettings.js';
import { openAndWaitForCloseConfirmModal } from '#/controllers/openConfirmModal.js';
import { type AiQuota, resolveAiQuotaUsage } from '#/helpers/aiQuota.js';
import { returnSessionId } from '#/helpers/chatReturnSessionId.js';
import type { ChatSettingsNavSection, ChatSettingsSection } from '#/helpers/chatSettingsSection.js';
import {
    ChatModelFamily,
    getChatUsageTotalTokens,
    resolveChatModelFamily,
    summarizeChatUsage,
} from '#/helpers/chatUsage.js';
import { enqueueInfoMessage, enqueueMessageFromError, enqueueSuccessMessage } from '#/helpers/enqueueMessage.js';
import { invalidateAiQuota, useAiQuota } from '#/hooks/useChatAccess.js';
import { useChatMonthlyUsage } from '#/hooks/useChatMonthlyUsage.js';
import { useChatSandboxResetSupported } from '#/hooks/useChatSandboxReset.js';
import { CHAT_SHARES_QUERY_KEY, invalidateChatSessions } from '#/hooks/useChatSessions.js';
import { useLocale } from '#/hooks/useLocale.js';
import { supportedLocales } from '#/i18n/core.js';
import { archiveAllChatSessions, deleteAllChatSessions } from '#/libs/ChatSessionsApi.js';
import { useThemeModeStore } from '#/store/useThemeModeStore.js';

type SettingsSection = ChatSettingsNavSection;

function resolveSettingsSection(initialSection: ChatSettingsSection | undefined): SettingsSection {
    if (initialSection === 'shared') return 'privacy';
    if (initialSection === 'redeem') return 'usage';
    // Skills is hidden in production until it's ready to ship.
    if (!initialSection || (IS_PRODUCTION && initialSection === 'skills')) return 'general';
    return initialSection;
}

interface ChatSettingsContentProps {
    initialSection?: ChatSettingsSection;
    /** Called when the user picks another section from the nav. */
    onSectionChange?: (section: SettingsSection) => void;
    activeSessionId: string | null;
    onOpenSession: (sessionId: string) => void;
    onDeleteSession: (sessionId: string) => void;
    onArchiveAllSessions?: () => void;
    onDeleteAllSessions: () => void;
    className?: string;
}

interface ChatSettingsPageProps extends Omit<ChatSettingsContentProps, 'className'> {
    onBack: () => void;
}

type PrivacyList = 'archived' | 'shared';

type ClearChatsAction = 'archive' | 'delete';

const navItemClassName =
    'flex h-10 shrink-0 items-center gap-3 rounded-lg px-3 text-left text-medium font-medium text-main hover:bg-lightBg';

const QuotaUsage = memo(function QuotaUsage({ quota }: { quota: AiQuota }) {
    const { usedPercent, limitReached } = resolveAiQuotaUsage(quota);
    const claimed = formatCompactCount(quota.totalCredits);

    return (
        <>
            <ChatSettingsRow
                label={<Trans>Claimed</Trans>}
                description={<Trans>Credits from your redeemed codes and grants.</Trans>}
            >
                <span className="text-medium font-bold text-main">
                    <Trans>{claimed} credits</Trans>
                </span>
            </ChatSettingsRow>
            <ChatSettingsRow
                label={<Trans>Used</Trans>}
                description={limitReached ? <Trans>Usage limit reached. Redeem a code to keep chatting.</Trans> : null}
            >
                <div className="flex items-center gap-3">
                    <div
                        role="progressbar"
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={usedPercent}
                        className="hidden h-1.5 w-24 overflow-hidden rounded-full bg-line sm:block"
                    >
                        <div
                            className={cn('h-full rounded-full', limitReached ? 'bg-danger' : 'bg-main')}
                            style={{ width: `${usedPercent}%` }}
                        />
                    </div>
                    <span className={cn('w-10 text-right text-medium', limitReached ? 'text-danger' : 'text-second')}>
                        {usedPercent}%
                    </span>
                </div>
            </ChatSettingsRow>
        </>
    );
});

/** General: theme and language shared with the whole site, plus chat behavior kept on this device. */
const GeneralSettings = memo(function GeneralSettings() {
    const { t } = useLingui();
    const themeMode = useThemeModeStore.use.themeMode();
    const setThemeMode = useThemeModeStore.use.setThemeMode();
    const locale = useLocale();
    const preferences = useChatPreferences();

    return (
        <ChatSettingsPanel footer={<Trans>Chat preferences are saved on this device.</Trans>}>
            <h3 className="text-base font-bold text-main">
                <Trans>General</Trans>
            </h3>
            <div className="flex flex-col divide-y divide-line">
                <ChatSettingsRow label={<Trans>Theme</Trans>}>
                    <SettingsSelect<ThemeMode>
                        label={t`Theme`}
                        value={themeMode}
                        options={[
                            { value: 'default', label: <Trans>System</Trans> },
                            { value: 'light', label: <Trans>Light</Trans> },
                            { value: 'dark', label: <Trans>Dark</Trans> },
                        ]}
                        onChange={setThemeMode}
                    />
                </ChatSettingsRow>
                <ChatSettingsRow label={<Trans>Language</Trans>}>
                    <SettingsSelect<Locale>
                        label={t`Language`}
                        value={locale}
                        options={getEnumAsArray(Locale).map((option) => ({
                            value: option.value,
                            label: supportedLocales[option.value],
                        }))}
                        onChange={async (next) => {
                            const data = new FormData();
                            data.append('locale', next);
                            await changeCookies(data);
                            // The chat iframe reads the locale cookie only when it loads.
                            window.location.reload();
                        }}
                    />
                </ChatSettingsRow>
                <ChatSettingsRow
                    label={<Trans>Reply activity</Trans>}
                    description={<Trans>How reasoning and tool calls show while a reply is working.</Trans>}
                >
                    <SettingsSelect<ChatReplyActivity>
                        label={t`Reply activity`}
                        value={preferences.replyActivity}
                        options={[
                            {
                                value: 'minimal',
                                label: <Trans>Minimal</Trans>,
                                description: (
                                    <Trans>Show only the reply, with one line of progress while it works</Trans>
                                ),
                            },
                            {
                                value: 'compact',
                                label: <Trans>Compact</Trans>,
                                description: (
                                    <Trans>Roll reasoning and tool calls in one line, folded into Worked</Trans>
                                ),
                            },
                            {
                                value: 'detailed',
                                label: <Trans>Detailed</Trans>,
                                description: <Trans>Show reasoning and tool calls, folded into Worked</Trans>,
                            },
                        ]}
                        onChange={(replyActivity) => writeChatPreferences({ replyActivity })}
                    />
                </ChatSettingsRow>
                <ChatSettingsRow
                    label={<Trans>Reply format</Trans>}
                    description={<Trans>How replies are laid out. Applies from your next message.</Trans>}
                >
                    <SettingsSelect<ChatResponseFormat>
                        label={t`Reply format`}
                        value={preferences.responseFormat}
                        options={[
                            {
                                value: 'markdown',
                                label: <Trans>Markdown</Trans>,
                                description: <Trans>Text with cards</Trans>,
                            },
                            {
                                value: 'openui',
                                label: <Trans>OpenUI</Trans>,
                                description: <Trans>Text with cards and layout blocks the assistant arranges</Trans>,
                            },
                        ]}
                        onChange={(responseFormat) => writeChatPreferences({ responseFormat })}
                    />
                </ChatSettingsRow>
                {preferences.responseFormat === 'openui' ? (
                    <ChatSettingsRow
                        label={<Trans>Firefly cards</Trans>}
                        description={
                            <Trans>
                                Show Firefly's token, post and profile cards in replies. Off leaves the layout to
                                OpenUI.
                            </Trans>
                        }
                    >
                        <Switch
                            aria-label={t`Firefly cards`}
                            checked={preferences.openUiCards}
                            onChange={(openUiCards) => writeChatPreferences({ openUiCards })}
                        />
                    </ChatSettingsRow>
                ) : null}
                <ChatSettingsRow
                    label={<Trans>Follow-up suggestions</Trans>}
                    description={<Trans>Suggest what to ask next under each reply.</Trans>}
                >
                    <Switch
                        aria-label={t`Follow-up suggestions`}
                        checked={preferences.followupSuggestions}
                        onChange={(followupSuggestions) => writeChatPreferences({ followupSuggestions })}
                    />
                </ChatSettingsRow>
                <ChatSettingsRow
                    label={<Trans>Send with Enter</Trans>}
                    description={
                        preferences.enterToSend ? (
                            <Trans>
                                <code className="rounded bg-lightBg px-1 font-mono text-main">Enter</code> sends,{' '}
                                <code className="rounded bg-lightBg px-1 font-mono text-main">Shift+Enter</code> adds a
                                new line.
                            </Trans>
                        ) : (
                            <Trans>
                                <code className="rounded bg-lightBg px-1 font-mono text-main">⌘/Ctrl+Enter</code> sends,{' '}
                                <code className="rounded bg-lightBg px-1 font-mono text-main">Enter</code> adds a new
                                line.
                            </Trans>
                        )
                    }
                >
                    <Switch
                        aria-label={t`Send with Enter`}
                        checked={preferences.enterToSend}
                        onChange={(enterToSend) => writeChatPreferences({ enterToSend })}
                    />
                </ChatSettingsRow>
                <ChatSettingsRow
                    label={<Trans>Reply notifications</Trans>}
                    description={<Trans>Notify you when a reply finishes while you are away.</Trans>}
                >
                    <Switch
                        aria-label={t`Reply notifications`}
                        checked={preferences.replyNotifications}
                        onChange={(replyNotifications) => writeChatPreferences({ replyNotifications })}
                    />
                </ChatSettingsRow>
            </div>
        </ChatSettingsPanel>
    );
});

function ChatModelName({ modelId }: { modelId: string | null }) {
    switch (resolveChatModelFamily(modelId)) {
        case ChatModelFamily.Smart:
            return <Trans>Smart</Trans>;
        case ChatModelFamily.Balanced:
            return <Trans>Balanced</Trans>;
        case ChatModelFamily.Flash:
            return <Trans>Flash</Trans>;
        case ChatModelFamily.Uncensored:
            return <Trans>Uncensored</Trans>;
        default:
            return <Trans>Smart</Trans>;
    }
}

/** This month's token spend from the agent, in total and per model. */
const MonthlyUsage = memo(function MonthlyUsage({ enabled }: { enabled: boolean }) {
    const { i18n } = useLingui();
    const { data, error, isLoading, refetch } = useChatMonthlyUsage(enabled);

    if (isLoading) {
        return (
            <div className="flex items-center justify-center py-6">
                <LoadingIcon size="lg" className="text-second" />
            </div>
        );
    }

    if (error || !data) {
        return (
            <ChatSettingsRow label={<Trans>Failed to load token usage</Trans>}>
                <ActionButton size="sm" variant="secondary" onClick={() => void refetch()}>
                    <Trans>Retry</Trans>
                </ActionButton>
            </ChatSettingsRow>
        );
    }

    const { totalTokens, rows } = summarizeChatUsage(data.usage);
    const dateFormat = new Intl.DateTimeFormat(i18n.locale, { month: 'short', day: 'numeric' });
    // `end` is exclusive, so the last day shown is the one before it.
    const start = dateFormat.format(new Date(data.period.start));
    const end = dateFormat.format(new Date(new Date(data.period.end).getTime() - 1));

    return (
        <>
            <ChatSettingsRow label={<Trans>Tokens this month</Trans>} description={`${start} – ${end}`}>
                <span className="text-medium font-bold text-main">{formatCompactCount(totalTokens)}</span>
            </ChatSettingsRow>
            {rows.length ? (
                rows.map((row) => {
                    const input = formatCompactCount(row.inputTokens);
                    const output = formatCompactCount(row.outputTokens);
                    const cached = formatCompactCount(row.cacheReadTokens);
                    return (
                        <ChatSettingsRow
                            key={row.modelId ?? ''}
                            label={<ChatModelName modelId={row.modelId} />}
                            description={
                                <Trans>
                                    Input {input} · Output {output} · Cached {cached}
                                </Trans>
                            }
                        >
                            <span className="text-medium text-second">
                                {formatCompactCount(getChatUsageTotalTokens(row))}
                            </span>
                        </ChatSettingsRow>
                    );
                })
            ) : (
                <NoResultsFallback size="sm" message={<Trans>No tokens used this month yet</Trans>} />
            )}
        </>
    );
});

/** Refetches the quota and token usage together and shows when they last came back. */
const UsageLastUpdated = memo(function UsageLastUpdated({ enabled }: { enabled: boolean }) {
    const { i18n, t } = useLingui();
    const quota = useAiQuota();
    const usage = useChatMonthlyUsage(enabled);
    const [now, setNow] = useState(Date.now);
    useInterval(() => setNow(Date.now()), 30_000);

    const updatedAt = Math.max(quota.dataUpdatedAt, usage.dataUpdatedAt);
    const elapsed = Math.max(now, updatedAt) - updatedAt;
    const isFetching = quota.isFetching || usage.isFetching;

    return (
        <>
            {updatedAt ? (
                <span>
                    {elapsed < 60_000 ? (
                        <Trans>Last updated: just now</Trans>
                    ) : (
                        <Trans>Last updated: {formatRelativeTime(updatedAt, { locale: i18n.locale, now })}</Trans>
                    )}
                </span>
            ) : null}
            <IconButton
                icon={RefreshIcon}
                label={t`Refresh`}
                size="sm"
                loading={isFetching}
                disabled={isFetching}
                onClick={() => {
                    setNow(Date.now());
                    void Promise.all([quota.refetch(), usage.refetch()]);
                }}
            />
        </>
    );
});

/** Usage: used quota and token spend, with Redeem opening the code form one level deeper. */
const UsageSettings = memo(function UsageSettings({
    enabled,
    initialRedeeming = false,
}: {
    enabled: boolean;
    initialRedeeming?: boolean;
}) {
    const { data, error, isLoading, refetch } = useAiQuota();
    const [redeeming, setRedeeming] = useState(initialRedeeming);

    if (redeeming) {
        return (
            <ChatSettingsPanel>
                <ChatRedeemCodeSettings onBack={() => setRedeeming(false)} />
            </ChatSettingsPanel>
        );
    }

    return (
        <ChatSettingsPanel footer={<UsageLastUpdated enabled={enabled} />}>
            <h3 className="text-base font-bold text-main">
                <Trans>Usage</Trans>
            </h3>
            <div className="flex flex-col divide-y divide-line">
                {data ? (
                    <QuotaUsage quota={data} />
                ) : isLoading ? (
                    <div className="flex items-center justify-center py-6">
                        <LoadingIcon size="lg" className="text-second" />
                    </div>
                ) : error ? (
                    <ChatSettingsRow label={<Trans>Failed to load AI usage</Trans>}>
                        <ActionButton size="sm" variant="secondary" onClick={() => void refetch()}>
                            <Trans>Retry</Trans>
                        </ActionButton>
                    </ChatSettingsRow>
                ) : null}
                <ChatSettingsRow
                    label={<Trans>Redeem code</Trans>}
                    description={<Trans>Redeem a code to add more AI usage.</Trans>}
                >
                    <ActionButton size="sm" variant="secondary" onClick={() => setRedeeming(true)}>
                        <Trans>Redeem</Trans>
                    </ActionButton>
                </ChatSettingsRow>
            </div>
            <h3 className="pt-5 text-base font-bold text-main">
                <Trans>Token usage</Trans>
            </h3>
            <div className="flex flex-col divide-y divide-line">
                <MonthlyUsage enabled={enabled} />
            </div>
        </ChatSettingsPanel>
    );
});

interface PrivacySettingsProps {
    enabled: boolean;
    activeSessionId: string | null;
    onOpenSession: (sessionId: string) => void;
    onDeleteSession: (sessionId: string) => void;
    onArchiveAllSessions?: () => void;
    onDeleteAllSessions: () => void;
    initialList?: PrivacyList;
}

/** Privacy: one row per list of chats, each opening that list one level deeper with a back button. */
const PrivacySettings = memo(function PrivacySettings({
    enabled,
    activeSessionId,
    onOpenSession,
    onDeleteSession,
    onArchiveAllSessions,
    onDeleteAllSessions,
    initialList,
}: PrivacySettingsProps) {
    const { t } = useLingui();
    const queryClient = useQueryClient();
    const [list, setList] = useState<PrivacyList | null>(initialList ?? null);
    const [clearing, setClearing] = useState<ClearChatsAction | null>(null);

    const handleClearChats = async (action: ClearChatsAction) => {
        const confirmed = await openAndWaitForCloseConfirmModal(
            action === 'archive'
                ? {
                      title: <Trans>Archive all chats?</Trans>,
                      content: (
                          <p className="text-medium text-main">
                              <Trans>
                                  All your chats, pinned ones included, move to Archived chats. You can still open them
                                  there.
                              </Trans>
                          </p>
                      ),
                      variant: 'normal',
                      enableCancelButton: true,
                      confirmButtonText: <Trans>Archive all</Trans>,
                  }
                : {
                      title: <Trans>Delete all chats?</Trans>,
                      content: (
                          <p className="text-medium text-main">
                              <Trans>
                                  All your chats, archived ones included, will be deleted and their shared links will
                                  stop working. This can&apos;t be undone.
                              </Trans>
                          </p>
                      ),
                      variant: 'danger',
                      enableCancelButton: true,
                      confirmButtonText: <Trans>Delete all</Trans>,
                  },
        );
        if (!confirmed) return;

        setClearing(action);

        try {
            if (action === 'archive') {
                const { count } = await archiveAllChatSessions();
                enqueueSuccessMessage(plural(count, { one: '# chat archived', other: '# chats archived' }));
                onArchiveAllSessions?.();
            } else {
                const { count } = await deleteAllChatSessions();
                enqueueSuccessMessage(plural(count, { one: '# chat deleted', other: '# chats deleted' }));
                void queryClient.invalidateQueries({ queryKey: CHAT_SHARES_QUERY_KEY });
                onDeleteAllSessions();
            }
        } catch (error) {
            enqueueMessageFromError(
                error,
                action === 'archive' ? t`Failed to archive chats.` : t`Failed to delete chats.`,
            );
        } finally {
            // Refetch even on failure: the backend may have finished before the response was lost.
            invalidateChatSessions();
            setClearing(null);
        }
    };

    if (list) {
        return (
            <>
                <div className="-ml-2 flex items-center gap-1">
                    <IconButton icon={ArrowLeftIcon} label={t`Back`} onClick={() => setList(null)} />
                    <h3 className="text-base font-bold text-main">
                        {list === 'archived' ? <Trans>Archived chats</Trans> : <Trans>Shared chats</Trans>}
                    </h3>
                </div>
                {list === 'archived' ? (
                    <ChatArchivedSessions
                        enabled={enabled}
                        activeSessionId={activeSessionId}
                        onSelect={onOpenSession}
                        onDelete={onDeleteSession}
                    />
                ) : (
                    <ChatSharedLinks enabled={enabled} />
                )}
            </>
        );
    }

    return (
        <>
            <h3 className="text-base font-bold text-main">
                <Trans>Privacy</Trans>
            </h3>
            <p className="pt-1 text-sm text-second">
                <Trans>Manage the chats you archived or shared, and the data Firefly AI keeps for you.</Trans>
            </p>
            <div className="flex flex-col divide-y divide-line">
                <ChatSettingsRow label={<Trans>Archived chats</Trans>}>
                    <ActionButton
                        size="sm"
                        variant="secondary"
                        aria-label={t`Manage archived chats`}
                        onClick={() => setList('archived')}
                    >
                        <Trans>Manage</Trans>
                    </ActionButton>
                </ChatSettingsRow>
                <ChatSettingsRow label={<Trans>Shared chats</Trans>}>
                    <ActionButton
                        size="sm"
                        variant="secondary"
                        aria-label={t`Manage shared chats`}
                        onClick={() => setList('shared')}
                    >
                        <Trans>Manage</Trans>
                    </ActionButton>
                </ChatSettingsRow>
                <ChatSettingsRow label={<Trans>Export data</Trans>}>
                    <ActionButton
                        size="sm"
                        variant="secondary"
                        onClick={() => enqueueInfoMessage(t`Exporting data is still in the works. Stay tuned.`)}
                    >
                        <Trans>Export data</Trans>
                    </ActionButton>
                </ChatSettingsRow>
                <ChatSettingsRow
                    label={<Trans>Archive all chats</Trans>}
                    description={<Trans>Move every chat to Archived chats.</Trans>}
                >
                    <ActionButton
                        size="sm"
                        variant="secondary"
                        loading={clearing === 'archive'}
                        disabled={clearing !== null}
                        onClick={() => void handleClearChats('archive')}
                    >
                        <Trans>Archive all</Trans>
                    </ActionButton>
                </ChatSettingsRow>
                <ChatSettingsRow
                    label={<Trans>Delete all chats</Trans>}
                    description={<Trans>Permanently delete every chat, archived ones included.</Trans>}
                >
                    <ActionButton
                        size="sm"
                        variant="danger"
                        loading={clearing === 'delete'}
                        disabled={clearing !== null}
                        onClick={() => void handleClearChats('delete')}
                    >
                        <Trans>Delete all</Trans>
                    </ActionButton>
                </ChatSettingsRow>
            </div>
        </>
    );
});

/** A section nav on the left and that section's rows on the right; shared by the settings page and modal. */
export const ChatSettingsContent = memo(function ChatSettingsContent({
    initialSection,
    onSectionChange,
    activeSessionId,
    onOpenSession,
    onDeleteSession,
    onArchiveAllSessions,
    onDeleteAllSessions,
    className,
}: ChatSettingsContentProps) {
    const { t } = useLingui();
    const [section, setSection] = useState<SettingsSection>(() => resolveSettingsSection(initialSection));
    const [query, setQuery] = useState('');
    const sandboxResetSupported = useChatSandboxResetSupported();

    useEffect(() => {
        void invalidateAiQuota();
    }, []);

    const navGroups = [
        {
            id: 'preferences',
            label: t`Preferences`,
            items: [
                { id: 'general', icon: SettingsIcon, label: t`General` },
                { id: 'appearance', icon: PaletteIcon, label: t`Appearance` },
                { id: 'usage', icon: GaugeIcon, label: t`Usage` },
                { id: 'memory', icon: BrainIcon, label: t`Memory` },
                { id: 'privacy', icon: LockIcon, label: t`Privacy` },
                // Shown only where the agent gives each user one shared computer.
                ...(sandboxResetSupported ? [{ id: 'computer', icon: DesktopIcon, label: t`Computer` } as const] : []),
            ],
        },
        {
            id: 'customize',
            label: t`Customize`,
            items: [
                // Skills is hidden in production until it's ready to ship.
                ...(IS_PRODUCTION ? [] : [{ id: 'skills', icon: DocumentTextIcon, label: t`Skills` } as const]),
                { id: 'connections', icon: LinkIcon, label: t`Connections` },
            ],
        },
    ] as const;
    const keyword = query.trim().toLowerCase();
    const visibleNavGroups = navGroups
        .map((group) => ({
            ...group,
            items: keyword ? group.items.filter(({ label }) => label.toLowerCase().includes(keyword)) : group.items,
        }))
        .filter(({ items }) => items.length);

    return (
        <div className={cn('relative flex flex-col border-t border-line text-left md:flex-row', className)}>
            <nav className="flex shrink-0 gap-1 overflow-x-auto border-b border-line p-3 md:w-52 md:flex-col md:border-b-0 md:border-r">
                <div className="mb-1 hidden h-10 shrink-0 items-center rounded-xl bg-lightBg px-3 text-main md:flex">
                    <SearchIcon width={18} height={18} className="shrink-0" />
                    <SearchInput
                        className="h-8"
                        aria-label={t`Search settings`}
                        placeholder={t`Search`}
                        value={query}
                        onChange={(ev) => setQuery(ev.currentTarget.value)}
                        onClear={() => setQuery('')}
                    />
                </div>
                {visibleNavGroups.map((group) => (
                    <div key={group.id} className="contents md:mt-3 md:flex md:flex-col md:gap-1">
                        <span className="hidden px-3 pb-1 text-sm text-second md:block">{group.label}</span>
                        {group.items.map(({ id, icon: Icon, label }) => (
                            <button
                                key={id}
                                type="button"
                                aria-current={section === id ? 'page' : undefined}
                                className={cn(navItemClassName, { 'bg-lightBg': section === id })}
                                onClick={() => {
                                    if (id === section) return;
                                    setSection(id);
                                    onSectionChange?.(id);
                                }}
                            >
                                <Icon width={18} height={18} aria-hidden />
                                {label}
                            </button>
                        ))}
                    </div>
                ))}
            </nav>

            {section === 'general' ? (
                <GeneralSettings />
            ) : section === 'appearance' ? (
                <ChatAppearanceSettings />
            ) : section === 'privacy' ? (
                <ChatSettingsPanel>
                    <PrivacySettings
                        enabled
                        activeSessionId={activeSessionId}
                        onOpenSession={onOpenSession}
                        onDeleteSession={onDeleteSession}
                        onArchiveAllSessions={onArchiveAllSessions}
                        onDeleteAllSessions={onDeleteAllSessions}
                        initialList={initialSection === 'shared' ? 'shared' : undefined}
                    />
                </ChatSettingsPanel>
            ) : section === 'memory' ? (
                <ChatSettingsPanel>
                    <ChatMemorySettings />
                </ChatSettingsPanel>
            ) : section === 'skills' ? (
                <ChatSettingsPanel>
                    <ChatSkillsSettings />
                </ChatSettingsPanel>
            ) : section === 'computer' ? (
                <ChatSettingsPanel>
                    <ChatComputerSettings />
                </ChatSettingsPanel>
            ) : section === 'connections' ? (
                <ChatSettingsPanel>
                    <ChatConnectionsSettings />
                </ChatSettingsPanel>
            ) : (
                <UsageSettings enabled initialRedeeming={initialSection === 'redeem'} />
            )}
        </div>
    );
});

/**
 * Host-side chat settings as a full page under `/chat/settings`, which a blank chat opens.
 * Back returns to the chat that opened it.
 */
export const ChatSettingsPage = memo(function ChatSettingsPage({ onBack, ...content }: ChatSettingsPageProps) {
    const { t } = useLingui();

    return (
        <div className="flex h-dvh w-full flex-col overflow-hidden bg-primaryBottom text-left">
            <header className="flex shrink-0 items-center gap-2 px-4 py-6 md:px-8 md:py-10">
                <IconButton icon={ArrowLeftIcon} label={t`Back to chat`} className="text-main" onClick={onBack} />
                <h1 className="min-w-0 flex-1 truncate text-2xl font-bold text-main">
                    <Trans>Settings</Trans>
                </h1>
            </header>
            <ChatSettingsContent {...content} className="min-h-0 flex-1" />
        </div>
    );
});

/** `/chat/settings/[section]` route: back returns to the thread that opened it, when one was passed. */
export const ChatSettingsRoute = memo(function ChatSettingsRoute({
    section,
    from,
}: {
    section?: ChatSettingsSection;
    from?: string;
}) {
    const router = useRouter();
    const sessionId = returnSessionId(from);
    const backPath = sessionId ? `/chat/${sessionId}` : '/chat';

    return (
        <ChatSettingsPage
            initialSection={section}
            onSectionChange={(next) => {
                // Shallow update: the page owns the section after mount, so no server round trip.
                // Only the trailing segment changes, so a locale prefix and `?from=` survive.
                const url = new URL(window.location.href);
                url.pathname = url.pathname.replace(/\/chat\/settings(\/[^/]*)?\/?$/, `/chat/settings/${next}`);
                window.history.replaceState(null, '', url);
            }}
            activeSessionId={sessionId}
            onBack={() => router.push(backPath)}
            onOpenSession={(id) => router.push(`/chat/${id}`)}
            onDeleteSession={(id) => {
                if (id === sessionId) router.push('/chat');
            }}
            onDeleteAllSessions={() => router.push('/chat')}
        />
    );
});

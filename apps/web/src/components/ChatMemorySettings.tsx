'use client';

import { BrainIcon } from '@dimensiondev/icons/BrainIcon';
import { DeleteIcon } from '@dimensiondev/icons/DeleteIcon';
import { ActionButton } from '@dimensiondev/ui/ActionButton';
import { IconButton } from '@dimensiondev/ui/IconButton';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { NoResultsFallback } from '@dimensiondev/ui/NoResultsFallback';
import { cn } from '@dimensiondev/utils/cn';
import { formatRelativeTime } from '@dimensiondev/utils/formatRelativeTime';
import { Trans, useLingui } from '@lingui/react/macro';
import { memo, useEffect, useRef, useState } from 'react';

import { ChatSettingsAgentComposer } from '#/components/ChatSettingsAgentComposer.js';
import { ChatSettingsRow } from '#/components/ChatSettingsRow.js';
import { openAndWaitForCloseConfirmModal } from '#/controllers/openConfirmModal.js';
import { downloadChatMemoriesZip } from '#/helpers/exportChatMemories.js';
import { type ChatMemoryTagGroup, groupChatMemories, summarizeMemoryTagValues } from '#/helpers/groupChatMemories.js';
import { memoryCategoryLabel, memoryTagLabel } from '#/helpers/memoryLabels.js';
import { invalidateAiQuota } from '#/hooks/useChatAccess.js';
import { invalidateChatMemories, useChatMemories } from '#/hooks/useChatMemories.js';
import { type ChatMemory, deleteChatMemory } from '#/providers/firefly/agent/ChatMemoriesApi.js';
import { instructChatMemory } from '#/providers/firefly/agent/ChatMemoryInstructApi.js';

function useMemoryMutation() {
    const { t } = useLingui();
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const run = async (action: () => Promise<unknown>) => {
        setBusy(true);
        setError(null);

        try {
            await action();
            await invalidateChatMemories();
            return true;
        } catch (cause: unknown) {
            setError(cause instanceof Error ? cause.message : t`Could not save. Try again.`);
            return false;
        } finally {
            setBusy(false);
        }
    };

    return { busy, error, run };
}

/**
 * Bottom composer for Memory settings. Sends a hidden `channel: "memory"`
 * agent turn (consumes quota); the assistant reply is never shown — the list
 * refreshes when the turn settles.
 */
const MemoryAgentInput = memo(function MemoryAgentInput({
    placeholder,
    disabled,
    onSettled,
}: {
    placeholder: string;
    disabled?: boolean;
    onSettled: () => void | Promise<void>;
}) {
    const { t } = useLingui();
    const [value, setValue] = useState('');
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const abortRef = useRef<AbortController | null>(null);
    const busyRef = useRef(false);

    useEffect(() => {
        return () => abortRef.current?.abort();
    }, []);

    const trimmed = value.trim();

    const send = async () => {
        if (busyRef.current || disabled || !trimmed) return;
        busyRef.current = true;
        abortRef.current?.abort();
        const controller = new AbortController();
        abortRef.current = controller;
        setBusy(true);
        setError(null);

        try {
            await instructChatMemory(trimmed, { signal: controller.signal });
            setValue('');
            await onSettled();
            void invalidateAiQuota();
        } catch (cause: unknown) {
            if (controller.signal.aborted) return;
            setError(cause instanceof Error ? cause.message : t`Could not update memory. Try again.`);
        } finally {
            if (abortRef.current === controller) abortRef.current = null;
            busyRef.current = false;
            setBusy(false);
        }
    };

    return (
        <ChatSettingsAgentComposer
            value={value}
            onChange={setValue}
            onSend={() => void send()}
            placeholder={placeholder}
            busy={busy}
            busyHint={<Trans>Updating memory…</Trans>}
            busyLabel={t`Updating memory`}
            sendLabel={t`Send`}
            disabled={disabled}
            error={error}
        />
    );
});

/** One list row: title · summary · Updated …, with delete. No navigation. */
const MemoryListRow = memo(function MemoryListRow({
    title,
    summary,
    updatedAt,
    onDelete,
}: {
    title: string;
    summary: string;
    updatedAt: string;
    onDelete: () => Promise<unknown>;
}) {
    const { t } = useLingui();
    const { busy, error, run } = useMemoryMutation();
    const relative = formatRelativeTime(updatedAt) || updatedAt;

    const confirmDelete = async () => {
        const confirmed = await openAndWaitForCloseConfirmModal({
            title: <Trans>Delete memory “{title}”?</Trans>,
            content: (
                <p className="text-medium text-main">
                    <Trans>Firefly AI will forget this memory. This can&apos;t be undone.</Trans>
                </p>
            ),
            variant: 'danger',
            enableCancelButton: true,
            confirmButtonText: <Trans>Delete</Trans>,
        });
        if (confirmed) await run(onDelete);
    };

    return (
        <li className="flex min-h-12 items-center gap-3 py-2">
            <div className="flex min-w-0 flex-1 items-center gap-3">
                <span className="w-36 shrink-0 truncate text-sm font-medium text-main" title={title}>
                    {title}
                </span>
                <span className="min-w-0 flex-1 truncate text-sm text-second" title={summary}>
                    {summary}
                </span>
                <span className="hidden shrink-0 text-xs text-third sm:inline">
                    <Trans>Updated {relative}</Trans>
                </span>
            </div>
            <IconButton
                icon={DeleteIcon}
                label={t`Delete`}
                className="shrink-0 text-second"
                loading={busy}
                onClick={() => void confirmDelete()}
            />
            {error ? (
                <span className="sr-only" role="alert">
                    {error}
                </span>
            ) : null}
        </li>
    );
});

const MemoryTagListRow = memo(function MemoryTagListRow({ group }: { group: ChatMemoryTagGroup }) {
    return (
        <MemoryListRow
            title={memoryTagLabel(group.tag)}
            summary={summarizeMemoryTagValues(group.memories)}
            updatedAt={group.updatedAt}
            onDelete={async () => {
                await Promise.all(group.memories.map((memory) => deleteChatMemory(memory.key)));
            }}
        />
    );
});

const MemoryKeyListRow = memo(function MemoryKeyListRow({ memory }: { memory: ChatMemory }) {
    return (
        <MemoryListRow
            title={memory.key}
            summary={memory.value}
            updatedAt={memory.updatedAt}
            onDelete={() => deleteChatMemory(memory.key)}
        />
    );
});

/** Facts the agent keeps about the user. Creates and edits go through the agent. */
export const ChatMemorySettings = memo(function ChatMemorySettings() {
    const { t } = useLingui();
    const { data, error, isLoading, refetch } = useChatMemories(true);

    const memories = data?.memories ?? [];
    const groups = groupChatMemories(memories, data?.categories ?? []);

    return (
        <div className="flex h-full min-h-0 flex-col">
            <div className="shrink-0">
                <div className="flex items-center justify-between gap-4">
                    <h3 className="text-base font-bold text-main">
                        <Trans>Memory</Trans>
                    </h3>
                    {data ? (
                        <span className="text-sm text-second">
                            {data.count} / {data.limit}
                        </span>
                    ) : null}
                </div>
                <p className="pt-1 text-sm text-second">
                    <Trans>
                        What Firefly AI remembers about you across conversations. Tell it what to remember below —
                        changes apply from your next message.
                    </Trans>
                </p>
            </div>

            {isLoading ? (
                <div className="flex flex-1 items-center justify-center py-6">
                    <LoadingIcon size="lg" className="text-second" />
                </div>
            ) : error ? (
                <div className="flex flex-1 items-center justify-between gap-4 py-4">
                    <span className="text-medium text-main">
                        <Trans>Failed to load memories.</Trans>
                    </span>
                    <ActionButton size="sm" variant="secondary" onClick={() => void refetch()}>
                        <Trans>Retry</Trans>
                    </ActionButton>
                </div>
            ) : (
                <>
                    {/* Vertical scroll only: a row wider than the list must never add a horizontal scrollbar. */}
                    <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden">
                        <div className="mt-4 border-t border-line">
                            <ChatSettingsRow
                                label={<Trans>Export memory</Trans>}
                                description={<Trans>Download your memory as a .zip of Markdown files.</Trans>}
                            >
                                <ActionButton
                                    size="sm"
                                    variant="secondary"
                                    disabled={memories.length === 0}
                                    aria-label={t`Export memory`}
                                    onClick={() => downloadChatMemoriesZip(memories)}
                                >
                                    <Trans>Export</Trans>
                                </ActionButton>
                            </ChatSettingsRow>
                        </div>
                        {memories.length === 0 ? (
                            <NoResultsFallback
                                size="md"
                                icon={<BrainIcon />}
                                message={<Trans>Firefly AI hasn&apos;t remembered anything about you yet.</Trans>}
                            />
                        ) : (
                            <div className="flex flex-col pt-2">
                                {groups.map((group, index) => (
                                    <section
                                        key={group.category}
                                        className={cn({
                                            'border-t border-line pt-4': index > 0,
                                            'pt-2': index === 0,
                                        })}
                                    >
                                        <h4 className="pb-1 text-sm font-semibold text-main">
                                            {memoryCategoryLabel(group.category)}
                                        </h4>
                                        <ul className="flex flex-col gap-0.5">
                                            {group.tags.map((tagGroup) => (
                                                <MemoryTagListRow key={tagGroup.tag} group={tagGroup} />
                                            ))}
                                            {group.untagged.map((memory) => (
                                                <MemoryKeyListRow key={memory.key} memory={memory} />
                                            ))}
                                        </ul>
                                    </section>
                                ))}
                            </div>
                        )}
                        {data && data.count >= data.limit ? (
                            <span className="block pt-3 text-xs text-second">
                                <Trans>Memory is full. Delete one before adding another.</Trans>
                            </span>
                        ) : null}
                    </div>
                    <MemoryAgentInput
                        placeholder={t`Tell Firefly what to remember`}
                        onSettled={async () => {
                            await refetch();
                        }}
                    />
                </>
            )}
        </div>
    );
});

'use client';

import { ArrowLeftIcon } from '@dimensiondev/icons/ArrowLeftIcon';
import { ArrowUpIcon } from '@dimensiondev/icons/ArrowUpIcon';
import { ChevronRightIcon } from '@dimensiondev/icons/ChevronRightIcon';
import { DeleteIcon } from '@dimensiondev/icons/DeleteIcon';
import { EditIcon } from '@dimensiondev/icons/EditIcon';
import { ActionButton } from '@dimensiondev/ui/ActionButton';
import { IconButton } from '@dimensiondev/ui/IconButton';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { cn } from '@dimensiondev/utils/cn';
import { formatRelativeTime } from '@dimensiondev/utils/formatRelativeTime';
import { plural } from '@lingui/core/macro';
import { Trans, useLingui } from '@lingui/react/macro';
import { memo, useEffect, useRef, useState } from 'react';

import {
    type ChatMemoryCategoryGroup,
    type ChatMemoryTagGroup,
    groupChatMemories,
} from '#/helpers/groupChatMemories.js';
import { invalidateAiQuota } from '#/hooks/useChatAccess.js';
import { invalidateChatMemories, useChatMemories } from '#/hooks/useChatMemories.js';
import { type ChatMemory, deleteChatMemory, type MemoryCategory } from '#/providers/firefly/agent/ChatMemoriesApi.js';
import { instructChatMemory } from '#/providers/firefly/agent/ChatMemoryInstructApi.js';

type TagRef = { readonly category: MemoryCategory; readonly tag: string };

type MemoryView =
    | { readonly kind: 'list' }
    | { readonly kind: 'tag'; readonly category: MemoryCategory; readonly tag: string }
    | { readonly kind: 'memory'; readonly key: string; readonly fromTag?: TagRef };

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

function useMemoryCategoryLabel() {
    const { t } = useLingui();

    return (category: MemoryCategory): string => {
        switch (category) {
            case 'profile':
                return t`Profile`;
            case 'preferences':
                return t`Preferences`;
            case 'trading':
                return t`Trading`;
            case 'interests':
                return t`Interests`;
            case 'other':
                return t`Other`;
        }
    };
}

/**
 * Bottom composer for Memory settings. Sends a hidden `channel: "memory"`
 * agent turn (consumes quota); the assistant reply is never shown — the list
 * or detail refreshes when the turn settles.
 */
const MemoryAgentInput = memo(function MemoryAgentInput({
    placeholder,
    memoryKey,
    disabled,
    onSettled,
}: {
    placeholder: string;
    /** When set, the prompt asks the agent to overwrite only this key. */
    memoryKey?: string;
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
    const canSend = !busy && !disabled && trimmed.length > 0;

    const send = async () => {
        if (busyRef.current || disabled || !trimmed) return;
        busyRef.current = true;
        abortRef.current?.abort();
        const controller = new AbortController();
        abortRef.current = controller;
        setBusy(true);
        setError(null);

        try {
            await instructChatMemory(trimmed, { key: memoryKey, signal: controller.signal });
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
        <div className="shrink-0 bg-primaryBottom pt-3">
            <div
                className={cn('flex items-end gap-2 rounded-2xl bg-lightBg px-3 py-2', {
                    'opacity-80': busy,
                })}
            >
                <textarea
                    rows={1}
                    value={value}
                    disabled={busy || disabled}
                    placeholder={placeholder}
                    aria-label={placeholder}
                    onChange={(event) => setValue(event.target.value)}
                    onKeyDown={(event) => {
                        if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing) return;
                        event.preventDefault();
                        void send();
                    }}
                    className="max-h-28 min-h-6 flex-1 resize-none border-0 bg-transparent px-0 py-1.5 text-sm text-main outline-none placeholder:text-third focus:ring-0 disabled:cursor-not-allowed"
                />
                <IconButton
                    icon={ArrowUpIcon}
                    label={busy ? t`Updating memory` : t`Send`}
                    size="md"
                    shape="circle"
                    loading={busy}
                    disabled={!canSend}
                    className="shrink-0 bg-main text-primaryBottom hover:bg-main/90 active:bg-main/90 disabled:opacity-40"
                    onClick={() => void send()}
                />
            </div>
            {error ? <p className="pt-2 text-xs text-danger">{error}</p> : null}
            {busy ? (
                <p className="pt-2 text-xs text-second">
                    <Trans>Updating memory…</Trans>
                </p>
            ) : null}
        </div>
    );
});

const MemoryRow = memo(function MemoryRow({ memory, onEdit }: { memory: ChatMemory; onEdit: () => void }) {
    const { t } = useLingui();
    const { busy, error, run } = useMemoryMutation();

    return (
        <li className="-mx-3 flex min-h-12 items-center gap-3 rounded-xl px-3 py-2 hover:bg-lightBg">
            <button type="button" className="flex min-w-0 flex-1 items-center gap-3 text-left" onClick={onEdit}>
                <span className="w-28 shrink-0 truncate text-sm font-medium text-main" title={memory.key}>
                    {memory.key}
                </span>
                <span className="min-w-0 flex-1 truncate text-sm text-second" title={memory.value}>
                    {memory.value}
                </span>
                <span className="hidden shrink-0 text-xs text-third sm:inline">
                    {formatRelativeTime(memory.updatedAt)}
                </span>
            </button>
            <div className="flex shrink-0 items-center">
                <IconButton icon={EditIcon} label={t`Edit`} className="text-second" disabled={busy} onClick={onEdit} />
                <IconButton
                    icon={DeleteIcon}
                    label={t`Delete`}
                    className="text-second"
                    loading={busy}
                    onClick={() => void run(() => deleteChatMemory(memory.key))}
                />
            </div>
            {error ? (
                <span className="sr-only" role="alert">
                    {error}
                </span>
            ) : null}
        </li>
    );
});

const MemoryTagRow = memo(function MemoryTagRow({ group, onOpen }: { group: ChatMemoryTagGroup; onOpen: () => void }) {
    const countLabel = plural(group.memories.length, {
        one: '# memory',
        other: '# memories',
    });

    return (
        <li className="-mx-3">
            <button
                type="button"
                className="flex min-h-12 w-full items-center gap-3 rounded-xl px-3 py-2 text-left hover:bg-lightBg"
                onClick={onOpen}
            >
                <span className="min-w-0 flex-1 truncate text-sm font-medium text-main" title={group.tag}>
                    {group.tag}
                </span>
                <span className="shrink-0 text-xs text-second">{countLabel}</span>
                <span className="hidden shrink-0 text-xs text-third sm:inline">
                    {formatRelativeTime(group.updatedAt)}
                </span>
                <ChevronRightIcon width={16} height={16} className="shrink-0 text-third" />
            </button>
        </li>
    );
});

const MemoryDetail = memo(function MemoryDetail({
    memory,
    categoryLabel,
    onBack,
}: {
    memory: ChatMemory;
    categoryLabel: string;
    onBack: () => void;
}) {
    const { t } = useLingui();
    const { busy, error, run } = useMemoryMutation();
    const { refetch } = useChatMemories(true);

    return (
        <div className="flex h-full min-h-0 flex-col">
            <div className="flex shrink-0 items-center justify-between gap-3">
                <div className="-ml-2 flex min-w-0 items-center gap-1">
                    <IconButton icon={ArrowLeftIcon} label={t`Back`} onClick={onBack} />
                    <h3 className="truncate text-base font-bold text-main">{memory.key}</h3>
                </div>
                <ActionButton
                    size="sm"
                    variant="secondary"
                    loading={busy}
                    disabled={busy}
                    onClick={async () => {
                        if (await run(() => deleteChatMemory(memory.key))) onBack();
                    }}
                >
                    <Trans>Delete</Trans>
                </ActionButton>
            </div>
            <p className="shrink-0 pt-1 text-sm text-second">
                {memory.tag ? (
                    <Trans>
                        {categoryLabel} · {memory.tag}
                    </Trans>
                ) : (
                    categoryLabel
                )}
                {' · '}
                <Trans>Last updated</Trans> {formatRelativeTime(memory.updatedAt) || memory.updatedAt}
            </p>
            {error ? <p className="shrink-0 pt-2 text-xs text-danger">{error}</p> : null}
            <div className="min-h-0 flex-1 overflow-y-auto py-4">
                <p className="whitespace-pre-wrap break-words text-sm text-main">{memory.value}</p>
            </div>
            <MemoryAgentInput
                memoryKey={memory.key}
                placeholder={t`Tell Firefly what to change`}
                onSettled={async () => {
                    await refetch();
                }}
            />
        </div>
    );
});

const MemoryTagView = memo(function MemoryTagView({
    tag,
    memories,
    onBack,
    onOpenMemory,
}: {
    tag: string;
    memories: readonly ChatMemory[];
    onBack: () => void;
    onOpenMemory: (key: string) => void;
}) {
    const { t } = useLingui();

    return (
        <div className="flex h-full min-h-0 flex-col">
            <div className="shrink-0">
                <div className="-ml-2 flex min-w-0 items-center gap-1">
                    <IconButton icon={ArrowLeftIcon} label={t`Back`} onClick={onBack} />
                    <h3 className="truncate text-base font-bold text-main">{tag}</h3>
                </div>
                <p className="pt-1 text-sm text-second">
                    {plural(memories.length, {
                        one: '# memory',
                        other: '# memories',
                    })}
                </p>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto pt-2">
                <ul className="flex flex-col gap-0.5">
                    {memories.map((memory) => (
                        <MemoryRow key={memory.key} memory={memory} onEdit={() => onOpenMemory(memory.key)} />
                    ))}
                </ul>
            </div>
            <MemoryAgentInput
                placeholder={t`Tell Firefly what to remember`}
                onSettled={async () => {
                    await invalidateChatMemories();
                }}
            />
        </div>
    );
});

function findTagGroup(
    groups: readonly ChatMemoryCategoryGroup[],
    category: MemoryCategory,
    tag: string,
): ChatMemoryTagGroup | undefined {
    const categoryGroup = groups.find((group) => group.category === category);
    return categoryGroup?.tags.find((group) => group.tag === tag);
}

/** Facts the agent keeps about the user. Creates and edits go through the agent. */
export const ChatMemorySettings = memo(function ChatMemorySettings() {
    const { t } = useLingui();
    const categoryLabel = useMemoryCategoryLabel();
    const { data, error, isLoading, refetch } = useChatMemories(true);
    const [view, setView] = useState<MemoryView>({ kind: 'list' });

    const memories = data?.memories ?? [];
    const groups = groupChatMemories(memories, data?.categories ?? []);

    const selectedMemory = view.kind === 'memory' ? memories.find((memory) => memory.key === view.key) : undefined;
    const selectedTag = view.kind === 'tag' ? findTagGroup(groups, view.category, view.tag) : undefined;

    // The selected key or tag was deleted (here or elsewhere) — drop back.
    useEffect(() => {
        if (isLoading || !data) return;
        if (view.kind === 'memory' && !selectedMemory) {
            setView(view.fromTag ? { kind: 'tag', ...view.fromTag } : { kind: 'list' });
        } else if (view.kind === 'tag' && !selectedTag) {
            setView({ kind: 'list' });
        }
    }, [view, selectedMemory, selectedTag, isLoading, data]);

    if (view.kind === 'memory' && selectedMemory) {
        return (
            <MemoryDetail
                memory={selectedMemory}
                categoryLabel={categoryLabel(selectedMemory.category)}
                onBack={() => setView(view.fromTag ? { kind: 'tag', ...view.fromTag } : { kind: 'list' })}
            />
        );
    }

    if (view.kind === 'tag' && selectedTag) {
        return (
            <MemoryTagView
                tag={selectedTag.tag}
                memories={selectedTag.memories}
                onBack={() => setView({ kind: 'list' })}
                onOpenMemory={(key) =>
                    setView({
                        kind: 'memory',
                        key,
                        fromTag: { category: view.category, tag: view.tag },
                    })
                }
            />
        );
    }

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
                    <div className="min-h-0 flex-1 overflow-y-auto pt-2">
                        {memories.length === 0 ? (
                            <p className="py-6 text-center text-sm text-second">
                                <Trans>Firefly AI hasn&apos;t remembered anything about you yet.</Trans>
                            </p>
                        ) : (
                            <div className="flex flex-col gap-4">
                                {groups.map((group) => (
                                    <section key={group.category}>
                                        <h4 className="pb-1 text-sm font-semibold text-second">
                                            {categoryLabel(group.category)}
                                        </h4>
                                        <ul className="flex flex-col gap-0.5">
                                            {group.tags.map((tagGroup) => (
                                                <MemoryTagRow
                                                    key={tagGroup.tag}
                                                    group={tagGroup}
                                                    onOpen={() =>
                                                        setView({
                                                            kind: 'tag',
                                                            category: group.category,
                                                            tag: tagGroup.tag,
                                                        })
                                                    }
                                                />
                                            ))}
                                            {group.untagged.map((memory) => (
                                                <MemoryRow
                                                    key={memory.key}
                                                    memory={memory}
                                                    onEdit={() => setView({ kind: 'memory', key: memory.key })}
                                                />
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

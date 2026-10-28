'use client';

import { AddIcon } from '@dimensiondev/icons/AddIcon';
import { DeleteIcon } from '@dimensiondev/icons/DeleteIcon';
import { EditIcon } from '@dimensiondev/icons/EditIcon';
import { ActionButton } from '@dimensiondev/ui/ActionButton';
import { IconButton } from '@dimensiondev/ui/IconButton';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { Trans, useLingui } from '@lingui/react/macro';
import { memo, useState } from 'react';

import { invalidateChatMemories, useChatMemories } from '#/hooks/useChatMemories.js';
import {
    type ChatMemory,
    deleteChatMemory,
    MEMORY_KEY_PATTERN,
    MEMORY_VALUE_MAX_LENGTH,
    putChatMemory,
} from '#/providers/firefly/agent/ChatMemoriesApi.js';

const fieldClassName =
    'w-full rounded-lg border border-line bg-primaryBottom px-3 py-2 text-sm text-main outline-none focus:border-main';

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

interface MemoryFormProps {
    /** Editing an existing memory locks its key; adding asks for one. */
    memory?: ChatMemory;
    onDone: () => void;
}

const MemoryForm = memo(function MemoryForm({ memory, onDone }: MemoryFormProps) {
    const { t } = useLingui();
    const [key, setKey] = useState(memory?.key ?? '');
    const [value, setValue] = useState(memory?.value ?? '');
    const { busy, error, run } = useMemoryMutation();

    const trimmedKey = key.trim();
    const trimmedValue = value.trim();
    const keyInvalid = !memory && trimmedKey.length > 0 && !MEMORY_KEY_PATTERN.test(trimmedKey);
    const canSave =
        !busy && MEMORY_KEY_PATTERN.test(trimmedKey) && trimmedValue.length > 0 && trimmedValue !== memory?.value;

    return (
        <form
            className="flex flex-col gap-2 py-3"
            onSubmit={async (event) => {
                event.preventDefault();
                if (!canSave) return;
                if (await run(() => putChatMemory(trimmedKey, trimmedValue))) onDone();
            }}
        >
            {memory ? (
                <span className="font-mono text-xs text-second">{memory.key}</span>
            ) : (
                <label className="flex flex-col gap-1">
                    <span className="text-xs text-second">
                        <Trans>Key</Trans>
                    </span>
                    <input
                        autoComplete="off"
                        spellCheck={false}
                        maxLength={80}
                        placeholder="main_chain"
                        value={key}
                        onChange={(event) => setKey(event.target.value.toLowerCase())}
                        className={fieldClassName}
                    />
                    {keyInvalid ? (
                        <span className="text-xs text-danger">
                            <Trans>Use lowercase letters, numbers, dots, dashes or underscores.</Trans>
                        </span>
                    ) : null}
                </label>
            )}
            <textarea
                aria-label={t`Value`}
                rows={3}
                maxLength={MEMORY_VALUE_MAX_LENGTH}
                placeholder={memory ? undefined : t`What Firefly AI should remember`}
                value={value}
                onChange={(event) => setValue(event.target.value)}
                className={fieldClassName}
            />
            {error ? <p className="text-xs text-danger">{error}</p> : null}
            <div className="flex justify-end gap-2">
                <ActionButton size="sm" variant="secondary" type="button" disabled={busy} onClick={onDone}>
                    <Trans>Cancel</Trans>
                </ActionButton>
                <ActionButton size="sm" type="submit" disabled={!canSave} loading={busy}>
                    <Trans>Save</Trans>
                </ActionButton>
            </div>
        </form>
    );
});

const MemoryRow = memo(function MemoryRow({ memory, onEdit }: { memory: ChatMemory; onEdit: () => void }) {
    const { t } = useLingui();
    const { busy, error, run } = useMemoryMutation();

    return (
        <li className="-mx-3 flex min-h-12 items-center gap-3 rounded-xl px-3 py-1.5 hover:bg-lightBg">
            <span className="w-32 shrink-0 truncate font-mono text-xs text-second" title={memory.key}>
                {memory.key}
            </span>
            <div className="flex min-w-0 flex-1 flex-col">
                <span className="truncate text-sm text-main" title={memory.value}>
                    {memory.value}
                </span>
                {error ? <span className="truncate text-xs text-danger">{error}</span> : null}
            </div>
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
        </li>
    );
});

/** The facts the agent keeps about the user, editable without asking the model. */
export const ChatMemorySettings = memo(function ChatMemorySettings() {
    const { t } = useLingui();
    const { data, error, isLoading, refetch } = useChatMemories(true);
    // `null` is browsing, `''` is adding, a key is editing that memory.
    const [editing, setEditing] = useState<string | null>(null);

    const memories = data?.memories ?? [];
    const isFull = !!data && data.count >= data.limit;

    return (
        <div className="flex flex-col pb-12">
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
                    What Firefly AI remembers about you across conversations. Changes apply from your next message.
                </Trans>
            </p>

            {isLoading ? (
                <div className="flex items-center justify-center py-6">
                    <LoadingIcon size="lg" className="text-second" />
                </div>
            ) : error ? (
                <div className="flex items-center justify-between gap-4 py-4">
                    <span className="text-medium text-main">
                        <Trans>Failed to load memories.</Trans>
                    </span>
                    <ActionButton size="sm" variant="secondary" onClick={() => void refetch()}>
                        <Trans>Retry</Trans>
                    </ActionButton>
                </div>
            ) : (
                <>
                    <ul className="flex flex-col gap-0.5 pt-2">
                        {memories.map((memory) =>
                            editing === memory.key ? (
                                <li key={memory.key}>
                                    <MemoryForm memory={memory} onDone={() => setEditing(null)} />
                                </li>
                            ) : (
                                <MemoryRow key={memory.key} memory={memory} onEdit={() => setEditing(memory.key)} />
                            ),
                        )}
                    </ul>
                    {memories.length === 0 && editing !== '' ? (
                        <p className="py-6 text-center text-sm text-second">
                            <Trans>Firefly AI hasn&apos;t remembered anything about you yet.</Trans>
                        </p>
                    ) : null}
                    {editing === '' ? <MemoryForm onDone={() => setEditing(null)} /> : null}
                    {isFull ? (
                        <span className="pt-3 text-xs text-second">
                            <Trans>Memory is full. Delete one to add another.</Trans>
                        </span>
                    ) : null}
                    {editing !== '' ? (
                        // Positioned against ChatSettingsModal's content pane, so it stays put while the list scrolls.
                        <IconButton
                            icon={AddIcon}
                            label={t`Add memory`}
                            size="lg"
                            shape="circle"
                            className="absolute bottom-5 right-6 bg-main text-primaryBottom shadow-lg hover:bg-main/90 active:bg-main/90 disabled:opacity-50"
                            disabled={isFull}
                            onClick={() => setEditing('')}
                        />
                    ) : null}
                </>
            )}
        </div>
    );
});

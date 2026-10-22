'use client';

import '@dimensiondev/ui/ThinkingIndicator.css';

import { LightbulbIcon } from '@dimensiondev/icons/LightbulbIcon';
import { LightningIcon } from '@dimensiondev/icons/LightningIcon';
import { ScaleIcon } from '@dimensiondev/icons/ScaleIcon';
import type { ChatCommand } from '@dimensiondev/ui/ChatCommandMenu';
import { ChatInput } from '@dimensiondev/ui/ChatInput';
import type { ChatToastState } from '@dimensiondev/ui/ChatToast';
import { ThinkingIndicator } from '@dimensiondev/ui/ThinkingIndicator';
import { UserMessage } from '@dimensiondev/ui/UserMessage';
import { cn } from '@dimensiondev/utils/cn';
import { memo, useEffect, useRef, useState } from 'react';

const MODEL_OPTIONS = [
    { id: 'terra', label: 'Smart', description: 'Most capable', icon: <LightbulbIcon width={16} height={16} /> },
    { id: 'luna', label: 'Balanced', description: 'Speed and quality', icon: <ScaleIcon width={16} height={16} /> },
    { id: 'flash', label: 'Flash', description: 'Fastest responses', icon: <LightningIcon width={16} height={16} /> },
] as const;

const COMMANDS: ChatCommand[] = [
    { name: 'compact', description: 'Compact older conversation history' },
    { name: 'reset', description: 'Retire this conversation and start fresh' },
    { name: 'clear', description: 'Clear conversation history' },
];

interface ThreadMessage {
    readonly id: string;
    readonly parts: Array<
        { type: 'text'; text: string } | { type: 'file'; mediaType: string; url: string; filename: string }
    >;
    readonly metadata?: { readonly optimistic?: boolean; readonly queued?: boolean; readonly status?: string };
}

interface Draft {
    readonly id: string;
    readonly text: string;
    readonly attachments: ReadonlyArray<{
        readonly id: string;
        readonly previewUrl: string;
        readonly filename: string;
    }>;
}

const USER_MESSAGE: ThreadMessage = {
    id: 'user-1',
    parts: [{ type: 'text', text: "What's ETH doing today?" }],
};

const PENDING_FOLLOWUP: ThreadMessage = {
    id: 'pending:seed',
    parts: [{ type: 'text', text: 'Compare that to BTC over the same window.' }],
    metadata: { optimistic: true, queued: true, status: 'submitted' },
};

function nextId(): string {
    return `draft-${crypto.randomUUID()}`;
}

function draftToThreadMessage(draft: Draft, pending: boolean): ThreadMessage {
    const parts: ThreadMessage['parts'] = [];
    if (draft.text) parts.push({ type: 'text', text: draft.text });

    for (const image of draft.attachments) {
        parts.push({
            type: 'file',
            mediaType: 'image/png',
            url: image.previewUrl,
            filename: image.filename,
        });
    }

    return {
        id: pending ? `pending:${draft.id}` : draft.id,
        parts,
        metadata: pending ? { optimistic: true, queued: true, status: 'submitted' } : undefined,
    };
}

const PreviewChatInput = memo(function PreviewChatInput({
    initialBusy,
    initialValue = '',
    showCommands = true,
    showThread = true,
}: {
    initialBusy: boolean;
    initialValue?: string;
    showCommands?: boolean;
    showThread?: boolean;
}) {
    const initialThread: readonly ThreadMessage[] = showThread
        ? initialBusy
            ? [USER_MESSAGE, PENDING_FOLLOWUP]
            : [USER_MESSAGE]
        : [];
    const [value, setValue] = useState(initialValue);
    const [attachments, setAttachments] = useState<Array<Draft['attachments'][number]>>([]);
    const [isBusy, setIsBusy] = useState(initialBusy);
    const [selectedModelId, setSelectedModelId] = useState('terra');
    const [toast, setToast] = useState<ChatToastState | null>(null);
    const [log, setLog] = useState<string | null>(null);
    const [thread, setThread] = useState<readonly ThreadMessage[]>(initialThread);
    const createdUrlsRef = useRef(new Set<string>());
    const selectedModel = MODEL_OPTIONS.find((option) => option.id === selectedModelId) ?? MODEL_OPTIONS[0];
    const confirmedThread = thread.filter((message) => !message.metadata?.optimistic);
    const pendingThread = thread.filter((message) => message.metadata?.optimistic);

    useEffect(
        () => () => {
            for (const url of createdUrlsRef.current) URL.revokeObjectURL(url);
        },
        [],
    );

    useEffect(() => {
        if (isBusy) return;
        setThread((current) => {
            if (!current.some((message) => message.metadata?.optimistic)) return current;
            return current.map((message) =>
                message.metadata?.optimistic ? { ...message, metadata: undefined } : message,
            );
        });
    }, [isBusy]);

    const handleSend = () => {
        const text = value.trim();
        if (!text && attachments.length === 0) return;
        const draft: Draft = { id: nextId(), text, attachments };
        setValue('');
        setAttachments([]);
        if (!showThread) {
            setLog(`Sent: ${text || 'Image'}`);
            return;
        }
        if (!isBusy) {
            setThread((current) => [...current, draftToThreadMessage(draft, false)]);
            setIsBusy(true);
            setLog(`Sent: ${text || 'Image'}`);
            return;
        }
        setThread((current) => [...current, draftToThreadMessage(draft, true)]);
        setLog(`Pending: ${text || 'Image'}`);
    };

    const handleAddFiles = (files: readonly File[]) => {
        setAttachments((current) => {
            const next = [...current];
            for (const file of files) {
                if (!file.type.startsWith('image/')) continue;
                if (next.length >= 4) {
                    setToast({ type: 'info', message: 'You can attach up to 4 images.' });
                    break;
                }
                const previewUrl = URL.createObjectURL(file);
                createdUrlsRef.current.add(previewUrl);
                next.push({ id: nextId(), previewUrl, filename: file.name || 'image.png' });
            }

            return next;
        });
    };

    return (
        <div className="flex w-full max-w-2xl flex-col gap-3">
            <div className="flex flex-wrap gap-1.5">
                <button
                    type="button"
                    className={cn('rounded-full border px-2.5 py-1 text-xs font-medium', {
                        'border-main bg-lightBg text-main': isBusy,
                        'border-secondaryLine text-second hover:bg-lightBg': !isBusy,
                    })}
                    onClick={() => setIsBusy((current) => !current)}
                >
                    {isBusy ? 'Agent busy' : 'Agent idle'}
                </button>
                <button
                    type="button"
                    className="rounded-full border border-secondaryLine px-2.5 py-1 text-xs font-medium text-second hover:bg-lightBg"
                    onClick={() => {
                        setValue(initialValue);
                        setAttachments([]);
                        setIsBusy(initialBusy);
                        setLog(null);
                        setToast(null);
                        setThread(initialThread);
                    }}
                >
                    Reset
                </button>
            </div>
            <div className="flex w-full flex-col overflow-hidden rounded-xl border border-secondaryLine bg-primaryBottom">
                {showThread ? (
                    <div className="flex flex-col gap-4 p-4">
                        {confirmedThread.map((message) => (
                            <UserMessage key={message.id} message={message} />
                        ))}
                        {isBusy ? <ThinkingIndicator /> : null}
                        {pendingThread.map((message) => (
                            <UserMessage key={message.id} message={message} />
                        ))}
                    </div>
                ) : null}
                <div className={showThread ? 'px-4 pb-4' : 'p-4'}>
                    <ChatInput
                        filled={showThread}
                        value={value}
                        onChange={setValue}
                        attachments={attachments}
                        onRemoveAttachment={(id) => {
                            const removed = attachments.find((item) => item.id === id);
                            if (removed?.previewUrl.startsWith('blob:')) {
                                createdUrlsRef.current.delete(removed.previewUrl);
                                URL.revokeObjectURL(removed.previewUrl);
                            }
                            setAttachments((current) => current.filter((item) => item.id !== id));
                        }}
                        onAddFiles={handleAddFiles}
                        fileAccept="image/jpeg,image/png,image/webp,image/gif"
                        acceptFile={(file) => file.type.startsWith('image/')}
                        attachDisabled={attachments.length >= 4}
                        isBusy={isBusy}
                        onSend={handleSend}
                        onStop={() => setIsBusy(false)}
                        commands={showCommands ? COMMANDS : []}
                        onSelectCommand={(name) => {
                            setValue('');
                            setLog(`Command: /${name}`);
                        }}
                        modelSelector={{
                            options: MODEL_OPTIONS,
                            selectedId: selectedModelId,
                            selectedLabel: selectedModel.label,
                            onSelect: setSelectedModelId,
                        }}
                        toast={toast}
                        onDismissToast={() => setToast(null)}
                    />
                </div>
            </div>
            {log ? <p className="text-sm text-second">{log}</p> : null}
        </div>
    );
});

export const ChatInputDemo = memo(function ChatInputDemo() {
    return <PreviewChatInput initialBusy />;
});

export const ChatInputEmptyDemo = memo(function ChatInputEmptyDemo() {
    return <PreviewChatInput initialBusy={false} showCommands={false} showThread={false} />;
});

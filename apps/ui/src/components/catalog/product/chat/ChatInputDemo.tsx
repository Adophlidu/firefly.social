'use client';

import '@dimensiondev/ui/ThinkingIndicator.css';

import { LightbulbIcon } from '@dimensiondev/icons/LightbulbIcon';
import { LightningIcon } from '@dimensiondev/icons/LightningIcon';
import { ScaleIcon } from '@dimensiondev/icons/ScaleIcon';
import type { ChatCommand } from '@dimensiondev/ui/ChatCommandMenu';
import { ChatInput, type ChatInputAttachment } from '@dimensiondev/ui/ChatInput';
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

function nextId(): string {
    return `draft-${crypto.randomUUID()}`;
}

function draftToThreadMessage(draft: Draft): ThreadMessage {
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

    return { id: draft.id, parts };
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
    const initialThread: readonly ThreadMessage[] = showThread ? [USER_MESSAGE] : [];
    const [value, setValue] = useState(initialValue);
    const [attachments, setAttachments] = useState<Array<Draft['attachments'][number]>>([]);
    const [isBusy, setIsBusy] = useState(initialBusy);
    const [selectedModelId, setSelectedModelId] = useState('terra');
    const [log, setLog] = useState<string | null>(null);
    const [thread, setThread] = useState<readonly ThreadMessage[]>(initialThread);
    const createdUrlsRef = useRef(new Set<string>());
    const selectedModel = MODEL_OPTIONS.find((option) => option.id === selectedModelId) ?? MODEL_OPTIONS[0];

    useEffect(
        () => () => {
            for (const url of createdUrlsRef.current) URL.revokeObjectURL(url);
        },
        [],
    );

    const handleSend = () => {
        if (isBusy) return;
        const text = value.trim();
        if (!text && attachments.length === 0) return;
        const draft: Draft = { id: nextId(), text, attachments };
        setValue('');
        setAttachments([]);
        if (!showThread) {
            setLog(`Sent: ${text || 'Image'}`);
            return;
        }
        setThread((current) => [...current, draftToThreadMessage(draft)]);
        setIsBusy(true);
        setLog(`Sent: ${text || 'Image'}`);
    };

    const handleAddFiles = (files: readonly File[]) => {
        setAttachments((current) => {
            const next = [...current];
            for (const file of files) {
                if (!file.type.startsWith('image/')) continue;
                if (next.length >= 4) {
                    setLog('You can attach up to 4 images.');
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
                        setThread(initialThread);
                    }}
                >
                    Reset
                </button>
            </div>
            <div className="flex w-full flex-col overflow-hidden rounded-xl border border-secondaryLine bg-primaryBottom">
                {showThread ? (
                    <div className="flex flex-col gap-4 p-4">
                        {thread.map((message) => (
                            <UserMessage key={message.id} message={message} />
                        ))}
                        {isBusy ? <ThinkingIndicator /> : null}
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

const UPLOAD_PREVIEW = `data:image/svg+xml,${encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64"><rect width="64" height="64" fill="#7c8db5"/></svg>',
)}`;

const UPLOADING_ATTACHMENTS: readonly ChatInputAttachment[] = [
    { id: 'a', previewUrl: UPLOAD_PREVIEW, filename: 'uploading.png', upload: { status: 'uploading', progress: 0.42 } },
    { id: 'b', previewUrl: UPLOAD_PREVIEW, filename: 'processing.png', upload: { status: 'processing' } },
    { id: 'c', previewUrl: UPLOAD_PREVIEW, filename: 'failed.png', upload: { status: 'failed' } },
    {
        id: 'd',
        previewUrl: '',
        filename: 'report.pdf',
        mediaType: 'application/pdf',
        upload: { status: 'uploading', progress: 0.68 },
    },
    {
        id: 'e',
        previewUrl: '',
        filename: 'prices.csv',
        mediaType: 'text/csv',
        upload: { status: 'processing' },
    },
    {
        id: 'f',
        previewUrl: '',
        filename: 'notes.md',
        mediaType: 'text/markdown',
        upload: { status: 'failed' },
    },
];

export const ChatInputUploadingDemo = memo(function ChatInputUploadingDemo() {
    const [value, setValue] = useState('');
    return (
        <div className="w-full max-w-xl">
            <ChatInput
                value={value}
                onChange={setValue}
                attachments={UPLOADING_ATTACHMENTS}
                onRetryAttachment={() => undefined}
                sendDisabled
                onSend={() => undefined}
            />
        </div>
    );
});

'use client';

import { useOnClickOutside } from '@dimensiondev/hooks/useOnClickOutside';
import { ArrowUpIcon } from '@dimensiondev/icons/ArrowUpIcon';
import { AttachmentIcon } from '@dimensiondev/icons/AttachmentIcon';
import { CloseIcon } from '@dimensiondev/icons/CloseIcon';
import { StopIcon } from '@dimensiondev/icons/StopIcon';
import { type ChatCommand, ChatCommandMenu } from '@dimensiondev/ui/ChatCommandMenu';
import { ChatModelMenu, type ChatModelMenuOption } from '@dimensiondev/ui/ChatModelMenu';
import { ChatQuote } from '@dimensiondev/ui/ChatQuote';
import { ComposerImageStrip, type ComposerImageStripItem } from '@dimensiondev/ui/ComposerImageStrip';
import { Tooltip } from '@dimensiondev/ui/Tooltip';
import { cn } from '@dimensiondev/utils/cn';
import { useLingui } from '@lingui/react/macro';
import { memo, type ReactNode, type Ref, useLayoutEffect, useRef, useState } from 'react';

import { stepComposerHistory } from '#/composerHistory.js';

const MIN_INPUT_HEIGHT_PX = 24;
const MAX_INPUT_HEIGHT_PX = 200;
// A double-click on Send swaps this control in before the second click lands.
const STOP_ARM_DELAY_MS = 500;

const composerActionClassName =
    'flex items-center justify-center rounded-full bg-black/5 text-[#374151] hover:bg-black/10 dark:bg-white/10 dark:text-main dark:hover:bg-white/15';

function filesFromDataTransfer(data: DataTransfer | null): File[] {
    if (!data) return [];
    if (data.files.length > 0) return Array.from(data.files);

    const files: File[] = [];
    for (const item of data.items) {
        if (item.kind !== 'file') continue;
        const file = item.getAsFile();
        if (file) files.push(file);
    }

    return files;
}

export type ChatInputAttachment = ComposerImageStripItem;

export interface ChatInputModelSelector {
    options: readonly ChatModelMenuOption[];
    selectedId: string;
    selectedLabel: string;
    onSelect: (id: string) => void;
}

export interface ChatInputProps {
    value: string;
    onChange: (value: string) => void;
    placeholder?: string;
    /**
     * Locks the composer (e.g. usage limit reached); pair it with a `placeholder` saying why.
     * Items already attached can still be removed.
     */
    disabled?: boolean;
    textareaRef?: Ref<HTMLTextAreaElement>;
    autoFocus?: boolean;
    className?: string;

    attachments?: readonly ChatInputAttachment[];
    onRemoveAttachment?: (id: string) => void;
    /** Runs from a failed upload's retry button. */
    onRetryAttachment?: (id: string) => void;
    onAddFiles?: (files: readonly File[]) => void | Promise<void>;
    /** `accept` of the file picker. Omit to allow any file type. */
    fileAccept?: string;
    /** Filters dropped, picked and pasted files. Omit to accept every file. */
    acceptFile?: (file: File) => boolean;
    attachDisabled?: boolean;

    /**
     * A turn is in flight. The action is Stop, and only a click runs `onStop`.
     * Enter does not send the next message and does not stop the current one.
     */
    isBusy?: boolean;
    /** Send stays disabled without showing Stop, such as while a settled thread is still resuming. */
    sendDisabled?: boolean;
    onSend: () => void;
    /** `'enter'`: Enter sends, Shift+Enter breaks a line. `'mod-enter'`: ⌘/Ctrl+Enter sends, Enter breaks a line. */
    sendShortcut?: 'enter' | 'mod-enter';
    onStop?: () => void;

    commands?: readonly ChatCommand[];
    onSelectCommand?: (name: string) => void;

    /** Omit to hide the model selector. */
    modelSelector?: ChatInputModelSelector;
    /**
     * Content in the model row, before the switcher. When set, that row sits under the field.
     * Later controls share this slot.
     */
    toolbar?: ReactNode;

    /** Smaller controls and padding, for a narrow host such as a docked window. */
    compact?: boolean;
    /** Fade in the light fill. Off keeps the empty-state composer transparent. */
    filled?: boolean;
    /** Dashed outline, for a composer whose chat is not kept (incognito). */
    dashed?: boolean;

    /** An entity card attached to the next message (rendered above the text). */
    contextCard?: ReactNode;
    onRemoveContextCard?: () => void;

    /** An excerpt of an assistant reply the next message asks about. Needs typed text to send. */
    quote?: string | null;
    onRemoveQuote?: () => void;

    /** Earlier input, newest first, recalled with ↑/↓ from an empty composer. Omit to keep the arrows as caret keys. */
    history?: readonly string[];
}

function noop() {
    return;
}

export const ChatInput = memo(function ChatInput({
    value,
    onChange,
    placeholder,
    disabled = false,
    textareaRef,
    autoFocus = false,
    className,
    attachments = [],
    onRemoveAttachment = noop,
    onRetryAttachment,
    onAddFiles,
    fileAccept,
    acceptFile,
    attachDisabled = false,
    isBusy = false,
    sendDisabled = false,
    onSend,
    sendShortcut = 'enter',
    onStop,
    commands = [],
    onSelectCommand,
    modelSelector,
    toolbar,
    compact = false,
    filled = true,
    dashed = false,
    contextCard,
    onRemoveContextCard,
    quote = null,
    onRemoveQuote,
    history = [],
}: ChatInputProps) {
    const { t } = useLingui();
    const innerTextareaRef = useRef<HTMLTextAreaElement>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const commandMenuRef = useRef<HTMLDivElement>(null);
    const modelMenuRef = useRef<HTMLDivElement>(null);
    const modelButtonRef = useRef<HTMLDivElement>(null);
    const isComposingRef = useRef(false);
    const wasBusyRef = useRef(isBusy);
    const ignoreStopClicksUntilRef = useRef(0);
    // The history entry on screen; stale once the text no longer matches it.
    const historyIndexRef = useRef<number | null>(null);
    const caretToEndRef = useRef(false);
    const [isDraggingOver, setIsDraggingOver] = useState(false);
    // A click away hides the slash menu until the text changes again.
    const [isCommandMenuDismissed, setIsCommandMenuDismissed] = useState(false);
    const [highlightedCommandIndex, setHighlightedCommandIndex] = useState(0);
    const [isModelMenuOpen, setIsModelMenuOpen] = useState(false);
    // Single row until the text wraps or has a newline; collapses again once cleared.
    const [isExpanded, setIsExpanded] = useState(false);

    const setTextareaNode = (node: HTMLTextAreaElement | null) => {
        innerTextareaRef.current = node;
        if (typeof textareaRef === 'function') textareaRef(node);
        else if (textareaRef) textareaRef.current = node;
    };

    useLayoutEffect(() => {
        const becameBusy = isBusy && !wasBusyRef.current;
        wasBusyRef.current = isBusy;
        if (!becameBusy) return;
        ignoreStopClicksUntilRef.current = performance.now() + STOP_ARM_DELAY_MS;
    }, [isBusy]);

    useLayoutEffect(() => {
        if (!caretToEndRef.current) return;
        caretToEndRef.current = false;
        const textarea = innerTextareaRef.current;
        textarea?.setSelectionRange(textarea.value.length, textarea.value.length);
    }, [value]);

    useOnClickOutside([commandMenuRef, innerTextareaRef], () => setIsCommandMenuDismissed(true));
    useOnClickOutside([modelButtonRef, modelMenuRef], () => setIsModelMenuOpen(false));

    useLayoutEffect(() => {
        const textarea = innerTextareaRef.current;
        if (!textarea) return;
        textarea.style.height = 'auto';
        if (!value) setIsExpanded(false);
        else if (!isExpanded && (value.includes('\n') || textarea.scrollHeight > MIN_INPUT_HEIGHT_PX)) {
            setIsExpanded(true);
        }
        const nextHeight = Math.max(MIN_INPUT_HEIGHT_PX, Math.min(textarea.scrollHeight, MAX_INPUT_HEIGHT_PX));
        textarea.style.height = `${nextHeight}px`;
        textarea.style.overflowY = textarea.scrollHeight > MAX_INPUT_HEIGHT_PX ? 'auto' : 'hidden';
    }, [value, isExpanded]);

    const canSend = quote ? Boolean(value.trim()) : Boolean(value.trim() || attachments.length || contextCard);
    const commandQuery = value.startsWith('/') && !value.slice(1).includes(' ') ? value.slice(1) : null;
    const visibleCommands =
        commandQuery !== null && !isCommandMenuDismissed && !disabled
            ? commands.filter((command) => command.name.startsWith(commandQuery))
            : [];
    const showCommandMenu = visibleCommands.length > 0;
    // After a completed `/name `, keep that command's argument hint in view while the arguments are typed.
    const hintedCommand = showCommandMenu
        ? undefined
        : commands.find((command) => command.argumentHint && value.startsWith(`/${command.name} `));
    const resolvedPlaceholder = placeholder ?? (quote ? t`Ask about this excerpt` : t`Ask anything`);
    const hasToolbar = toolbar !== undefined && toolbar !== null;
    // A toolbar needs its own row under the field, the same shape as a wrapped draft.
    const isStacked = isExpanded || hasToolbar;
    const actionSizeClassName = compact ? 'size-8' : 'size-10';
    const actionIconSize = compact ? 16 : 20;

    const handleAddDroppedFiles = (incoming: readonly File[]) => {
        const files = acceptFile ? incoming.filter(acceptFile) : incoming;
        if (disabled || !onAddFiles || files.length === 0) return;
        void onAddFiles(files);
    };

    const handleSelectCommand = (name: string) => {
        setHighlightedCommandIndex(0);
        onSelectCommand?.(name);
    };

    const handleSend = () => {
        if (disabled) return;
        setIsModelMenuOpen(false);
        onSend();
    };

    return (
        <div className={cn('w-full', className)}>
            <div
                className={cn(
                    'relative isolate flex w-full flex-col border bg-white/[0.58] shadow-[0_4px_20px_-2px_rgba(180,160,200,0.08),0_2px_6px_-1px_rgba(0,0,0,0.02)] backdrop-blur-[8px] dark:bg-white/5',
                    compact ? 'gap-2 px-3' : 'gap-3 px-4',
                    isStacked
                        ? compact
                            ? 'rounded-2xl py-3'
                            : 'rounded-3xl py-4'
                        : compact
                          ? 'rounded-[28px] py-2'
                          : 'rounded-[36px] py-2.5',
                    { 'border-dashed': dashed },
                    isDraggingOver ? 'border-main' : dashed ? 'border-second' : 'dark:border-line border-white/85',
                )}
                onDragEnter={(event) => {
                    if (disabled || !onAddFiles || !Array.from(event.dataTransfer.types).includes('Files')) return;
                    event.preventDefault();
                    setIsDraggingOver(true);
                }}
                onDragOver={(event) => {
                    if (disabled || !onAddFiles || !Array.from(event.dataTransfer.types).includes('Files')) return;
                    event.preventDefault();
                    setIsDraggingOver(true);
                }}
                onDragLeave={(event) => {
                    if (event.currentTarget.contains(event.relatedTarget as Node | null)) return;
                    setIsDraggingOver(false);
                }}
                onDrop={(event) => {
                    event.preventDefault();
                    setIsDraggingOver(false);
                    handleAddDroppedFiles(filesFromDataTransfer(event.dataTransfer));
                }}
            >
                <div
                    aria-hidden
                    className={cn(
                        'bg-lightBg pointer-events-none absolute inset-0 -z-10 rounded-[inherit] transition-opacity duration-500 ease-out motion-reduce:transition-none',
                        filled ? 'opacity-100' : 'opacity-0',
                    )}
                />
                {onAddFiles ? (
                    <input
                        ref={fileInputRef}
                        type="file"
                        accept={fileAccept}
                        multiple
                        className="hidden"
                        aria-label={t`Attach files`}
                        onChange={(event) => {
                            const files = Array.from(event.target.files ?? []);
                            event.target.value = '';
                            handleAddDroppedFiles(files);
                        }}
                    />
                ) : null}
                {showCommandMenu ? (
                    <ChatCommandMenu
                        ref={commandMenuRef}
                        heading={t`Commands`}
                        tip={t`Press Tab to select the highlighted command`}
                        commands={[...visibleCommands]}
                        highlightedIndex={highlightedCommandIndex}
                        onHover={setHighlightedCommandIndex}
                        onSelect={handleSelectCommand}
                    />
                ) : null}
                {hintedCommand ? (
                    <div className="border-line bg-primaryBottom shadow-popover pointer-events-none absolute bottom-full left-0 mb-2 max-w-md truncate rounded-xl border px-3 py-1.5 text-xs">
                        <span className="text-main font-bold">/{hintedCommand.name}</span>{' '}
                        <span className="text-second font-mono">{hintedCommand.argumentHint}</span>
                    </div>
                ) : null}

                {contextCard ? (
                    <div className="relative w-full max-w-[360px]">
                        <div inert={disabled} className="[&>*]:!my-0">
                            {contextCard}
                        </div>
                        {onRemoveContextCard ? (
                            <button
                                type="button"
                                aria-label={t`Remove attached card`}
                                className="bg-main text-primaryBottom absolute -right-2 -top-2 flex size-5 items-center justify-center rounded-full"
                                onClick={onRemoveContextCard}
                            >
                                <CloseIcon width={12} height={12} strokeWidth={2.5} />
                            </button>
                        ) : null}
                    </div>
                ) : null}

                {quote ? <ChatQuote text={quote} onRemove={onRemoveQuote} className="px-1" /> : null}

                <ComposerImageStrip
                    attachments={attachments}
                    onRemove={onRemoveAttachment}
                    onRetry={onRetryAttachment}
                />

                <div
                    inert={disabled}
                    className={cn('flex flex-wrap items-center gap-x-2', {
                        'gap-y-3': isStacked,
                        'opacity-60': disabled,
                    })}
                >
                    <textarea
                        ref={setTextareaNode}
                        autoFocus={autoFocus}
                        disabled={disabled}
                        rows={1}
                        className={cn(
                            'text-main placeholder:text-second max-h-[200px] min-h-6 min-w-0 flex-1 resize-none border-0 bg-transparent p-0 text-base leading-6 outline-none focus:border-0 focus:outline-none focus:ring-0',
                            isStacked ? 'order-first basis-full' : 'order-2',
                        )}
                        placeholder={resolvedPlaceholder}
                        value={value}
                        onChange={(event) => {
                            setIsCommandMenuDismissed(false);
                            setHighlightedCommandIndex(0);
                            onChange(event.target.value);
                        }}
                        onPaste={(event) => {
                            if (!onAddFiles) return;
                            const files = filesFromDataTransfer(event.clipboardData);
                            if (!files.length || (acceptFile && !files.some(acceptFile))) return;
                            event.preventDefault();
                            handleAddDroppedFiles(files);
                        }}
                        onCompositionStart={() => {
                            isComposingRef.current = true;
                        }}
                        onCompositionEnd={() => {
                            isComposingRef.current = false;
                        }}
                        onKeyDown={(event) => {
                            if (showCommandMenu && !isComposingRef.current && !event.nativeEvent.isComposing) {
                                if (event.key === 'ArrowDown') {
                                    event.preventDefault();
                                    setHighlightedCommandIndex((current) => (current + 1) % visibleCommands.length);
                                    return;
                                }
                                if (event.key === 'ArrowUp') {
                                    event.preventDefault();
                                    setHighlightedCommandIndex(
                                        (current) => (current - 1 + visibleCommands.length) % visibleCommands.length,
                                    );
                                    return;
                                }
                                if ((event.key === 'Enter' || event.key === 'Tab') && !event.shiftKey) {
                                    event.preventDefault();
                                    handleSelectCommand(visibleCommands[highlightedCommandIndex].name);
                                    return;
                                }
                                if (event.key === 'Escape') {
                                    event.preventDefault();
                                    setIsCommandMenuDismissed(true);
                                    return;
                                }
                            }

                            if (
                                (event.key === 'ArrowUp' || event.key === 'ArrowDown') &&
                                !event.shiftKey &&
                                !event.altKey &&
                                !event.metaKey &&
                                !event.ctrlKey &&
                                !isComposingRef.current &&
                                !event.nativeEvent.isComposing
                            ) {
                                const step = stepComposerHistory(
                                    history,
                                    historyIndexRef.current,
                                    value,
                                    event.key === 'ArrowUp' ? 'up' : 'down',
                                );
                                if (!step) return;
                                event.preventDefault();
                                historyIndexRef.current = step.index;
                                if (step.value === value) return;
                                caretToEndRef.current = true;
                                // A recalled `/command` is sent text, not a menu query.
                                setIsCommandMenuDismissed(true);
                                onChange(step.value);
                                return;
                            }

                            if (event.key !== 'Enter' || event.shiftKey) return;
                            if (sendShortcut === 'mod-enter' && !event.metaKey && !event.ctrlKey) return;
                            if (isComposingRef.current || event.nativeEvent.isComposing) return;
                            event.preventDefault();
                            // A send keystroke must not reach Stop. The draft stays until this turn ends.
                            if (isBusy || sendDisabled) return;
                            handleSend();
                        }}
                    />

                    <div className="order-1 flex items-center gap-2 empty:hidden">
                        {onAddFiles ? (
                            <Tooltip content={t`Attach`} placement="top">
                                <button
                                    type="button"
                                    aria-label={t`Attach`}
                                    disabled={attachDisabled}
                                    className={cn(composerActionClassName, actionSizeClassName, 'disabled:opacity-40')}
                                    onClick={() => fileInputRef.current?.click()}
                                >
                                    <AttachmentIcon width={actionIconSize} height={actionIconSize} />
                                </button>
                            </Tooltip>
                        ) : null}
                    </div>

                    <div
                        className={cn('flex items-center gap-2 px-2 empty:hidden', {
                            'order-2 min-w-0 flex-1': hasToolbar,
                            'order-3': !hasToolbar,
                        })}
                    >
                        {toolbar}
                        {modelSelector ? (
                            <div ref={modelButtonRef} className="relative shrink-0">
                                <button
                                    type="button"
                                    aria-label={t`Select model`}
                                    aria-expanded={isModelMenuOpen}
                                    className="text-main hover:bg-line flex items-center rounded-full px-2.5 py-1.5 text-xs"
                                    onClick={() => setIsModelMenuOpen((current) => !current)}
                                >
                                    {modelSelector.selectedLabel}
                                </button>
                                {isModelMenuOpen ? (
                                    <ChatModelMenu
                                        ref={modelMenuRef}
                                        options={modelSelector.options}
                                        selectedId={modelSelector.selectedId}
                                        onSelect={(id) => {
                                            setIsModelMenuOpen(false);
                                            modelSelector.onSelect(id);
                                        }}
                                    />
                                ) : null}
                            </div>
                        ) : null}
                    </div>

                    <div className="order-3 ml-auto flex items-center">
                        {isBusy ? (
                            <Tooltip content={t`Stop`} placement="top">
                                <button
                                    type="button"
                                    aria-label={t`Stop`}
                                    className={cn(
                                        'bg-main text-primaryBottom flex shrink-0 items-center justify-center rounded-full',
                                        actionSizeClassName,
                                    )}
                                    onKeyDown={(event) => {
                                        if (event.key === 'Enter' || event.key === ' ') event.preventDefault();
                                    }}
                                    onClick={(event) => {
                                        if (
                                            event.detail === 0 ||
                                            performance.now() < ignoreStopClicksUntilRef.current
                                        ) {
                                            return;
                                        }
                                        onStop?.();
                                    }}
                                >
                                    <StopIcon variant="filled" width={actionIconSize - 2} height={actionIconSize - 2} />
                                </button>
                            </Tooltip>
                        ) : (
                            <Tooltip content={t`Send`} placement="top">
                                <button
                                    type="button"
                                    disabled={!canSend || disabled || sendDisabled}
                                    aria-label={t`Send`}
                                    className={cn(
                                        'bg-main text-primaryBottom flex shrink-0 items-center justify-center rounded-full disabled:opacity-40',
                                        actionSizeClassName,
                                    )}
                                    onClick={handleSend}
                                >
                                    <ArrowUpIcon width={actionIconSize} height={actionIconSize} />
                                </button>
                            </Tooltip>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
});

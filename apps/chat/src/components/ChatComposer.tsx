'use client';

import { IS_PRODUCTION } from '@dimensiondev/constants';
import { useChatPreferences } from '@dimensiondev/hooks/useChatPreferences';
import { ChatAttachButton } from '@dimensiondev/ui/ChatAttachButton';
import type { ChatCommand } from '@dimensiondev/ui/ChatCommandMenu';
import { ChatInput } from '@dimensiondev/ui/ChatInput';
import { ClientToolCard } from '@dimensiondev/ui/ClientToolCard';
import { Trans, useLingui } from '@lingui/react/macro';
import { memo, type ReactNode, type RefObject } from 'react';

import { ChatModelIcon } from '#/components/ChatModelIcon.js';
import { ChatModelSwitch } from '#/components/ChatModelSwitch.js';
import type { useComposerState } from '#/hooks/useComposerState.js';
import { hasUnfinishedChatAttachment, MAX_CHAT_ATTACHMENTS } from '#/lib/chatAttachments.js';
import { type ChatModelId, getChatModelOption, getChatModelOptions, parseChatModelId } from '#/lib/models.js';

interface ChatComposerProps {
    textareaRef: RefObject<HTMLTextAreaElement | null>;
    composer: ReturnType<typeof useComposerState>;
    hasMessages: boolean;
    /** This thread's earlier input, newest first, for ↑/↓ recall. */
    inputHistory: readonly string[];
    isIncognito: boolean;
    /** Over quota: nothing can be typed or sent. */
    disabled: boolean;
    /** Why the composer is disabled; replaces the row under the input. */
    disabledNotice?: ReactNode;
    /** The input's placeholder while disabled. */
    disabledPlaceholder?: string;
    /** A turn the person can stop is running. */
    isBusy: boolean;
    /** Sending is refused without a turn to stop (a quiet resume). */
    isSendLocked: boolean;
    onSend: () => void;
    onStop: () => void;
    commands: ChatCommand[];
    onSelectCommand: (name: string) => void;
    selectedModelId: ChatModelId;
    onSelectModel: (modelId: ChatModelId) => void;
    /** The host's mini window: smaller controls, and the model switch moves into the input's own row. */
    mini?: boolean;
}

/** The chat's `ChatInput`, wired to the composer state, with the attach button and model switch under it. */
export const ChatComposer = memo(function ChatComposer({
    textareaRef,
    composer,
    hasMessages,
    inputHistory,
    isIncognito,
    disabled,
    disabledNotice,
    disabledPlaceholder,
    isBusy,
    isSendLocked,
    onSend,
    onStop,
    commands,
    onSelectCommand,
    selectedModelId,
    onSelectModel,
    mini = false,
}: ChatComposerProps) {
    const { t } = useLingui();
    const { enterToSend, showModelSelector } = useChatPreferences();
    const { value, quote, contextCard, attachments } = composer;

    const modelSelector =
        !IS_PRODUCTION && showModelSelector
            ? {
                  options: getChatModelOptions().map((option) => ({
                      id: option.id,
                      label: option.label,
                      description: option.description,
                      icon: <ChatModelIcon modelId={option.id} className="shrink-0 text-main" />,
                  })),
                  selectedId: selectedModelId,
                  selectedLabel: getChatModelOption(selectedModelId).label,
                  onSelect: (id: string) => {
                      const parsed = parseChatModelId(id);
                      if (parsed) onSelectModel(parsed);
                  },
              }
            : undefined;

    const disclaimer =
        hasMessages && !isIncognito ? (
            <p className="min-w-0 flex-1 text-center text-caption text-second">
                <Trans>Firefly AI can make mistakes. Always do your own research.</Trans>
            </p>
        ) : null;

    const modelSwitch = modelSelector ? null : (
        <ChatModelSwitch
            className={!mini && !disclaimer ? 'ml-auto' : 'shrink-0'}
            selectedModelId={selectedModelId}
            onSelectModel={onSelectModel}
            // Mini puts the switch in the input's own (isolated) row, where a downward menu on a
            // blank chat would sit under the starter prompts; the window's blank chat leaves room
            // above the centered composer.
            placement={mini || hasMessages ? 'top' : 'bottom'}
            // Mini left-aligns the switch, so a right-anchored menu would overflow the window's left edge.
            align={mini ? 'start' : 'end'}
        />
    );
    const attachButton = (
        <ChatAttachButton
            onAddFiles={composer.addFiles}
            disabled={disabled || attachments.length >= MAX_CHAT_ATTACHMENTS}
            iconSize={mini ? 16 : 20}
            className="size-8 rounded-lg text-main hover:bg-line"
        />
    );
    // The "+" sits at the left of the model switch's row. The mini window is too narrow for the disclaimer
    // and the switch to share a line under the input, so that row moves into the input.
    const toolbar = mini ? (
        <>
            {attachButton}
            {modelSwitch}
        </>
    ) : modelSelector ? (
        <>
            {attachButton}
            {disclaimer}
        </>
    ) : null;
    const footer = disabledNotice ? (
        disabledNotice
    ) : mini ? (
        disclaimer
    ) : modelSwitch ? (
        <>
            {attachButton}
            {disclaimer}
            {modelSwitch}
        </>
    ) : null;

    return (
        <div className="flex w-full max-w-2xl flex-col gap-1">
            <ChatInput
                textareaRef={textareaRef}
                autoFocus
                filled={hasMessages}
                dashed={isIncognito}
                placeholder={
                    disabled && disabledPlaceholder
                        ? disabledPlaceholder
                        : hasMessages && !quote
                          ? t`Ask anything, or type / for commands`
                          : undefined
                }
                value={value}
                onChange={composer.setValue}
                disabled={disabled}
                attachments={composer.composerAttachments}
                onRemoveAttachment={composer.removeAttachment}
                onRetryAttachment={composer.retryAttachment}
                onAddFiles={composer.addFiles}
                hideAttachButton
                isBusy={isBusy}
                sendDisabled={isSendLocked || hasUnfinishedChatAttachment(attachments)}
                onSend={onSend}
                sendShortcut={enterToSend ? 'enter' : 'mod-enter'}
                onStop={onStop}
                commands={commands}
                onSelectCommand={onSelectCommand}
                modelSelector={modelSelector}
                toolbar={toolbar ?? undefined}
                compact={mini}
                contextCard={
                    contextCard ? (
                        <ClientToolCard name={contextCard.name} payload={contextCard.payload} compact />
                    ) : undefined
                }
                onRemoveContextCard={() => composer.setContextCard(null)}
                quote={quote}
                onRemoveQuote={() => composer.setQuote(null)}
                history={inputHistory}
            />
            {/* min-h-8 keeps a notice row as tall as the attach/model-switch row it replaces. */}
            {footer ? <div className="flex min-h-8 items-center gap-2 px-4">{footer}</div> : null}
        </div>
    );
});

'use client';

import { IS_PRODUCTION } from '@dimensiondev/constants';
import { useChatPreferences } from '@dimensiondev/hooks/useChatPreferences';
import type { ChatCommand } from '@dimensiondev/ui/ChatCommandMenu';
import { ChatInput } from '@dimensiondev/ui/ChatInput';
import { ClientToolCard } from '@dimensiondev/ui/ClientToolCard';
import { Trans, useLingui } from '@lingui/react/macro';
import { memo, type RefObject } from 'react';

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
}

/** The chat's `ChatInput`, wired to the composer state, with the model switch under it. */
export const ChatComposer = memo(function ChatComposer({
    textareaRef,
    composer,
    hasMessages,
    inputHistory,
    isIncognito,
    disabled,
    isBusy,
    isSendLocked,
    onSend,
    onStop,
    commands,
    onSelectCommand,
    selectedModelId,
    onSelectModel,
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

    return (
        <div className="flex w-full max-w-2xl flex-col gap-1">
            <ChatInput
                textareaRef={textareaRef}
                autoFocus
                filled={hasMessages}
                dashed={isIncognito}
                placeholder={hasMessages && !quote ? t`Ask anything, or type / for commands` : undefined}
                value={value}
                onChange={composer.setValue}
                disabled={disabled}
                attachments={composer.composerAttachments}
                onRemoveAttachment={composer.removeAttachment}
                onRetryAttachment={composer.retryAttachment}
                onAddFiles={composer.addFiles}
                attachDisabled={attachments.length >= MAX_CHAT_ATTACHMENTS}
                isBusy={isBusy}
                sendDisabled={isSendLocked || hasUnfinishedChatAttachment(attachments)}
                onSend={onSend}
                sendShortcut={enterToSend ? 'enter' : 'mod-enter'}
                onStop={onStop}
                commands={commands}
                onSelectCommand={onSelectCommand}
                modelSelector={modelSelector}
                toolbar={modelSelector ? (disclaimer ?? undefined) : undefined}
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
            {modelSelector ? null : (
                <div className="flex items-center gap-2 px-2">
                    {disclaimer}
                    <ChatModelSwitch
                        className={disclaimer ? 'shrink-0' : 'ml-auto'}
                        selectedModelId={selectedModelId}
                        onSelectModel={onSelectModel}
                        placement={hasMessages ? 'top' : 'bottom'}
                    />
                </div>
            )}
        </div>
    );
});

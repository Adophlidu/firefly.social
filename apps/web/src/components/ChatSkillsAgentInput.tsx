'use client';

import { ActionButton } from '@dimensiondev/ui/ActionButton';
import { Trans, useLingui } from '@lingui/react/macro';
import { memo, useEffect, useRef, useState } from 'react';

import { ChatSettingsAgentComposer } from '#/components/ChatSettingsAgentComposer.js';
import { invalidateAiQuota } from '#/hooks/useChatAccess.js';
import { invalidateChatSkills } from '#/hooks/useChatSkills.js';
import {
    type ChatSettingsAnswer,
    type ChatSettingsInteraction,
    runChatSettingsTurn,
} from '#/providers/firefly/agent/ChatSettingsTurnApi.js';

interface PendingCard {
    interaction: ChatSettingsInteraction;
    resolve: (answer: ChatSettingsAnswer) => void;
}

/** An install confirmation or approval the agent is waiting on, answered in place. */
const SkillAgentCard = memo(function SkillAgentCard({ card }: { card: PendingCard }) {
    const { request } = card.interaction;
    const options = request.options ?? [];

    return (
        <div className="mb-3 flex flex-col gap-3 rounded-2xl border border-line p-4">
            {request.title ? <span className="text-medium font-bold text-main">{request.title}</span> : null}
            {/* Plain text from the agent or the skill's author; never rendered as HTML. */}
            <p className="max-h-60 overflow-y-auto whitespace-pre-wrap break-words text-sm text-second">
                {request.prompt}
            </p>
            {options.length ? (
                <div className="flex flex-wrap gap-2">
                    {options.map((option) => (
                        <ActionButton
                            key={option.id}
                            size="sm"
                            variant={
                                option.style === 'danger'
                                    ? 'danger'
                                    : option.style === 'primary'
                                      ? 'primary'
                                      : 'secondary'
                            }
                            onClick={() => card.resolve({ optionId: option.id })}
                        >
                            {option.label}
                        </ActionButton>
                    ))}
                </div>
            ) : (
                <span className="text-xs text-second">
                    <Trans>Type your answer below.</Trans>
                </span>
            )}
        </div>
    );
});

/**
 * Bottom composer for Skills settings, the same flow as Memory: what the user
 * types (a description or a skill link) goes to the agent on a hidden
 * `channel: "skills"` turn with their chat model, and the list reloads when it
 * settles. Install and approval cards show above the composer.
 */
export const ChatSkillsAgentInput = memo(function ChatSkillsAgentInput() {
    const { t } = useLingui();
    const [value, setValue] = useState('');
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [card, setCard] = useState<PendingCard | null>(null);
    const abortRef = useRef<AbortController | null>(null);
    const busyRef = useRef(false);

    useEffect(() => {
        return () => abortRef.current?.abort();
    }, []);

    const freeformCard = card && !card.interaction.request.options?.length ? card : null;

    const waitForAnswer = (interaction: ChatSettingsInteraction, signal: AbortSignal) =>
        new Promise<ChatSettingsAnswer>((resolve, reject) => {
            const onAbort = () => reject(signal.reason);
            signal.addEventListener('abort', onAbort, { once: true });
            setCard({
                interaction,
                resolve: (answer) => {
                    signal.removeEventListener('abort', onAbort);
                    setCard(null);
                    resolve(answer);
                },
            });
        });

    const send = async () => {
        const trimmed = value.trim();
        if (freeformCard) {
            if (!trimmed) return;
            setValue('');
            freeformCard.resolve({ text: trimmed });
            return;
        }
        if (busyRef.current || !trimmed) return;
        busyRef.current = true;
        const controller = new AbortController();
        abortRef.current = controller;
        setBusy(true);
        setError(null);

        try {
            await runChatSettingsTurn(trimmed, {
                channel: 'skills',
                signal: controller.signal,
                onInteraction: (interaction) => waitForAnswer(interaction, controller.signal),
            });
            setValue('');
            await invalidateChatSkills();
            void invalidateAiQuota();
        } catch (cause: unknown) {
            if (controller.signal.aborted) return;
            setError(cause instanceof Error ? cause.message : t`Could not update your skills. Try again.`);
            // A skill may still have been saved before the turn failed.
            void invalidateChatSkills();
        } finally {
            if (abortRef.current === controller) abortRef.current = null;
            busyRef.current = false;
            setBusy(false);
            setCard(null);
        }
    };

    return (
        <ChatSettingsAgentComposer
            value={value}
            onChange={setValue}
            onSend={() => void send()}
            placeholder={freeformCard ? t`Type your answer` : t`Describe a skill or paste a skill link`}
            busy={busy}
            busyHint={<Trans>Working on your skill…</Trans>}
            busyLabel={t`Working on your skill`}
            sendLabel={t`Send`}
            editableWhileBusy={!!freeformCard}
            error={error}
        >
            {card ? <SkillAgentCard card={card} /> : null}
        </ChatSettingsAgentComposer>
    );
});

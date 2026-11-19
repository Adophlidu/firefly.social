import {
    CHAT_OPENUI_CARDS_HEADER,
    CHAT_RESPONSE_FORMAT_HEADER,
    readChatPreferences,
} from '@dimensiondev/utils/chatPreferences';
import { useLingui } from '@lingui/react/macro';
import type { EveMessageData } from 'eve/client';
import { useEveAgent, type UseEveAgentHelpers } from 'eve/react';
import { type RefObject, useCallback, useEffect, useRef, useState } from 'react';

import { EVE_HOST } from '#/constants.js';
import { useEnqueueSnackbar } from '#/hooks/useEnqueueSnackbar.js';
import type { ChatSessionHistory } from '#/lib/api.js';
import { getAuthHeaders } from '#/lib/auth.js';
import { createChatReducer } from '#/lib/chatReducer.js';
import { historyStreamIndex } from '#/lib/historyCache.js';
import { clearLeftMidTurn, historyNeedsResume, markLeftMidTurn, wasLeftMidTurn } from '#/lib/historyNeedsResume.js';
import { PRIVATE_SESSION_HEADER } from '#/lib/incognito.js';
import type { ChatModelId } from '#/lib/models.js';
import { deriveTurnState, type TurnState, waitingInputsOf } from '#/lib/turnState.js';

const chatReducer = createChatReducer();

interface UseChatAgentOptions {
    initialData: ChatSessionHistory | null;
    latestData: ChatSessionHistory | null;
    isIncognito: boolean;
    selectedModelId: ChatModelId;
    /** `latestData` has turns this mount never resumed into; remount from it. */
    onOutdated: () => void;
    onError: (error: Error) => void;
}

type ChatAgentHelpers = UseEveAgentHelpers<EveMessageData>;

interface ChatAgent extends TurnState {
    agent: ChatAgentHelpers;
    messages: ChatAgentHelpers['data']['messages'];
    /** `agent.send`, recording which replies predate it for the follow-up chips. */
    send: (...args: Parameters<ChatAgentHelpers['send']>) => Promise<void>;
    /** `agent.respond`, recording the same. */
    respond: (...args: Parameters<ChatAgentHelpers['respond']>) => Promise<void>;
    /** Stop: cancels the running turn and releases a last row stuck on `streaming`. */
    stop: () => void;
    /** Message ids that predate the latest local send or answer; `null` before one. */
    followupBaseline: ReadonlySet<string> | null;
    /** `isSendBlocked`, also set by a send before the agent reports its turn. */
    isBusyRef: RefObject<boolean>;
    isQuietResumeRef: RefObject<boolean>;
    isWaitingOnInputRef: RefObject<boolean>;
    pendingQuestionRef: RefObject<TurnState['pendingQuestion']>;
}

/**
 * Sent only for the OpenUI format, read per request so the setting applies
 * from the next turn. Markdown is the agent's default and needs no header:
 * a custom header has to be in the agent's CORS allowlist, so sending one an
 * older agent build does not know would fail the preflight of every message.
 */
function responseFormatHeaders(): Record<string, string> {
    const { responseFormat, openUiCards } = readChatPreferences();
    if (responseFormat === 'markdown') return {};
    return openUiCards
        ? { [CHAT_RESPONSE_FORMAT_HEADER]: responseFormat }
        : { [CHAT_RESPONSE_FORMAT_HEADER]: responseFormat, [CHAT_OPENUI_CARDS_HEADER]: 'off' };
}

/**
 * The eve agent for this mount, hydrated from `initialData`, plus what the
 * composer and the thread make of its state.
 */
export function useChatAgent({
    initialData,
    latestData,
    isIncognito,
    selectedModelId,
    onOutdated,
    onError,
}: UseChatAgentOptions): ChatAgent {
    const { t } = useLingui();
    const enqueueSnackbar = useEnqueueSnackbar();
    const selectedModelIdRef = useRef(selectedModelId);
    selectedModelIdRef.current = selectedModelId;
    // Stop (or a settled turn) releases a last-row that stayed `streaming`
    // after the client store went idle, so the composer does not stay locked.
    const [releasedStreamingMessageId, setReleasedStreamingMessageId] = useState<string | null>(null);

    // The model rides on a per-request header, and eve re-resolves a headers
    // function before every request (stream reconnects included), so reading
    // the ref here is what makes a model switched mid-thread apply to the
    // next turn without remounting the hook.
    const requestHeaders = useCallback(
        async () => ({
            ...(await getAuthHeaders()),
            'x-firefly-model': selectedModelIdRef.current,
            ...responseFormatHeaders(),
            ...(isIncognito ? { [PRIVATE_SESSION_HEADER]: '1' } : {}),
        }),
        [isIncognito],
    );

    // Read once: eve takes its resume option at mount.
    const [shouldResume] = useState(
        () =>
            initialData !== null &&
            (historyNeedsResume(initialData.events) || wasLeftMidTurn(initialData.session.sessionId)),
    );
    const agent = useEveAgent({
        host: EVE_HOST,
        headers: requestHeaders,
        reducer: chatReducer,
        initialEvents: initialData?.events,
        initialSession: initialData
            ? {
                  sessionId: initialData.session.sessionId,
                  streamIndex: initialData.streamIndex ?? initialData.events.length,
              }
            : undefined,
        resume: shouldResume,
        onError,
    });

    // Without a resume, turns that landed elsewhere after `initialData` only show
    // up through the fresh `/history`; remount from it while nothing was sent here.
    const mountedStreamIndex = initialData ? historyStreamIndex(initialData) : 0;
    useEffect(() => {
        if (shouldResume || !latestData || agent.status !== 'ready') return;
        if (agent.session?.streamIndex !== mountedStreamIndex) return;
        if (historyStreamIndex(latestData) > mountedStreamIndex) onOutdated();
    }, [shouldResume, latestData, agent.status, agent.session?.streamIndex, mountedStreamIndex, onOutdated]);

    const messages = agent.data.messages;
    const messagesRef = useRef(messages);
    messagesRef.current = messages;
    // Follow-up chips show only under a reply this mount started; a reload or a resume shows none.
    // Holds the message ids that predate the latest local send or answer.
    const [followupBaseline, setFollowupBaseline] = useState<ReadonlySet<string> | null>(null);
    const agentSend = agent.send;
    const send = useCallback(
        (...args: Parameters<typeof agentSend>) => {
            setFollowupBaseline(new Set(messagesRef.current.map((message) => message.id)));
            return agentSend(...args);
        },
        [agentSend],
    );
    const agentRespond = agent.respond;
    const respond = useCallback(
        (...args: Parameters<typeof agentRespond>) => {
            // Answering continues the waiting reply, so that reply still counts as new.
            setFollowupBaseline(new Set(messagesRef.current.slice(0, -1).map((message) => message.id)));
            return agentRespond(...args);
        },
        [agentRespond],
    );

    const lastMessage = messages.at(-1);
    const turnState = deriveTurnState({
        status: agent.status,
        activeTurnId: agent.conversation.activeTurnId,
        waitingInputs: waitingInputsOf(agent.conversation),
        lastMessage,
        releasedStreamingMessageId,
    });
    const { isSendBlocked, isWaitingOnInput, isQuietResume, pendingQuestion } = turnState;
    // Sends set this ahead of the agent reporting the turn, so a second click cannot start another.
    const isBusyRef = useRef(isSendBlocked);
    isBusyRef.current = isSendBlocked;
    const isQuietResumeRef = useRef(isQuietResume);
    isQuietResumeRef.current = isQuietResume;
    const isWaitingOnInputRef = useRef(isWaitingOnInput);
    isWaitingOnInputRef.current = isWaitingOnInput;
    const pendingQuestionRef = useRef(pendingQuestion);
    pendingQuestionRef.current = pendingQuestion;

    // Switching threads mid-turn leaves a cache without that turn; mark it so
    // the reopen resumes and follows the turn instead of mounting settled.
    const liveSessionIdRef = useRef(agent.session?.sessionId);
    liveSessionIdRef.current = agent.session?.sessionId;
    useEffect(
        () => () => {
            const id = liveSessionIdRef.current;
            if (isIncognito) return;
            if (id && (isBusyRef.current || isWaitingOnInputRef.current)) markLeftMidTurn(id);
        },
        [isIncognito],
    );
    useEffect(() => {
        const id = agent.session?.sessionId;
        if (id && agent.status === 'ready' && !isSendBlocked && !isWaitingOnInput) clearLeftMidTurn(id);
    }, [agent.session?.sessionId, agent.status, isSendBlocked, isWaitingOnInput]);

    const stop = () => {
        if (lastMessage?.role === 'assistant' && lastMessage.metadata?.status === 'streaming') {
            setReleasedStreamingMessageId(lastMessage.id);
        }
        // Durable, guarded by the turn the hook is following, and it keeps the
        // local stream attached so `turn.cancelled` can settle the in-flight
        // assistant message. Nothing to do before the first turn has an id.
        if (!agent.session?.sessionId) return;
        void agent.cancel().catch((error: unknown) => {
            enqueueSnackbar(error instanceof Error ? error.message : t`Cancel failed.`, { variant: 'error' });
        });
    };

    return {
        agent,
        messages,
        send,
        respond,
        stop,
        followupBaseline,
        ...turnState,
        isBusyRef,
        isQuietResumeRef,
        isWaitingOnInputRef,
        pendingQuestionRef,
    };
}

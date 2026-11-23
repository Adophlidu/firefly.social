import {
    CHAT_OPENUI_CARDS_HEADER,
    CHAT_RESPONSE_FORMAT_HEADER,
    readChatPreferences,
} from '@dimensiondev/utils/chatPreferences';
import { useLingui } from '@lingui/react/macro';
import { activeTurn, type SessionView } from 'eve/events';
import { useEveAgent, type UseEveAgentReturn } from 'eve/react';
import { type RefObject, useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { EVE_HOST } from '#/constants.js';
import { useEnqueueSnackbar } from '#/hooks/useEnqueueSnackbar.js';
import type { ChatSessionHistory } from '#/lib/api.js';
import { getAuthHeaders } from '#/lib/auth.js';
import { createChatMessageProjector, latestConversationIndex } from '#/lib/chatMessages.js';
import { clearLeftMidTurn, historyNeedsResume, markLeftMidTurn, wasLeftMidTurn } from '#/lib/historyNeedsResume.js';
import { PRIVATE_SESSION_HEADER } from '#/lib/incognito.js';
import type { ChatModelId } from '#/lib/models.js';
import { isSessionEndedError } from '#/lib/sessionEnded.js';
import {
    canHydrate,
    coveredStreamIndex,
    hasStreamPositions,
    isSettled,
    pendingInteractions,
    toAgentTurnStatus,
} from '#/lib/sessionEvents.js';
import { deriveTurnState, type TurnState } from '#/lib/turnState.js';

interface UseChatAgentOptions {
    initialData: ChatSessionHistory | null;
    latestData: ChatSessionHistory | null;
    isIncognito: boolean;
    selectedModelId: ChatModelId;
    /** `latestData` has turns this mount never resumed into; remount from it. */
    onOutdated: () => void;
    onError: (error: Error) => void;
}

type ChatAgentHelpers = UseEveAgentReturn;

interface ChatAgent extends TurnState {
    agent: ChatAgentHelpers;
    /** eve's messages in the view model the shared chat components render. */
    messages: ReturnType<ReturnType<typeof createChatMessageProjector>>;
    /** eve's fold of the session's events: turns, interactions, failures. */
    view: SessionView;
    /** Idle with no open turn, not even one paused on a person. */
    isAgentSettled: boolean;
    /** The stream cursor this mount hydrated up to. */
    mountedStreamIndex: number;
    /**
     * eve refused a send, an answer or the stream because the session can no
     * longer take requests (ended, or left behind by an eve upgrade). The
     * thread stays readable; the person starts a new chat to go on.
     */
    isSessionEnded: boolean;
    isSessionEndedRef: RefObject<boolean>;
    /** Records a failure that says the session has ended. Returns whether it was one. */
    noteSessionEnded: (error: unknown) => boolean;
    /** `agent.send`, recording which replies predate it for the follow-up chips. */
    send: ChatAgentHelpers['send'];
    /** `agent.respond`, recording the same. */
    respond: ChatAgentHelpers['respond'];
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

    const [sessionEndedSeen, setSessionEndedSeen] = useState(false);
    const noteSessionEnded = useCallback((error: unknown) => {
        if (!isSessionEndedError(error)) return false;
        setSessionEndedSeen(true);
        return true;
    }, []);
    const handleError = useCallback(
        (error: Error) => {
            noteSessionEnded(error);
            onError(error);
        },
        [noteSessionEnded, onError],
    );

    // Read once, like every eve option: the events to hydrate and whether to resume.
    const [mount] = useState(() => {
        if (initialData === null) return { events: undefined, streamIndex: 0, resume: false };
        // Events eve cannot read (saved by eve < 1.0, or from an agent on a newer eve) are
        // dropped, and the thread replays from the stream instead of failing to mount.
        if (!canHydrate(initialData.events)) return { events: undefined, streamIndex: 0, resume: true };
        return {
            events: initialData.events,
            // What eve resumes from and reports as `session.streamIndex` once hydrated.
            streamIndex: coveredStreamIndex(initialData.events),
            resume: historyNeedsResume(initialData.events) || wasLeftMidTurn(initialData.session.sessionId),
        };
    });
    const shouldResume = mount.resume;
    const agent = useEveAgent({
        baseUrl: EVE_HOST,
        headers: requestHeaders,
        initialEvents: mount.events,
        initialSession: initialData
            ? { sessionId: initialData.session.sessionId, streamIndex: mount.streamIndex }
            : undefined,
        resume: shouldResume,
        onError: handleError,
    });
    const view = agent.view;
    const isAgentSettled = isSettled(agent);
    const isSessionEnded = sessionEndedSeen || isSessionEndedError(agent.error);
    const isSessionEndedRef = useRef(isSessionEnded);
    isSessionEndedRef.current = isSessionEnded;

    // Without a resume, turns that landed elsewhere after `initialData` only show
    // up through the fresh `/history`; remount from it while nothing was sent here.
    const mountedStreamIndex = mount.streamIndex;
    useEffect(() => {
        if (shouldResume || !latestData || !isAgentSettled) return;
        if (agent.session?.streamIndex !== mountedStreamIndex) return;
        if (!hasStreamPositions(latestData.events)) return;
        if (coveredStreamIndex(latestData.events) > mountedStreamIndex) onOutdated();
    }, [shouldResume, latestData, isAgentSettled, agent.session?.streamIndex, mountedStreamIndex, onOutdated]);

    const [projectMessages] = useState(createChatMessageProjector);
    const messages = useMemo(
        () => projectMessages(agent.messages, agent.events),
        [projectMessages, agent.messages, agent.events],
    );
    const messagesRef = useRef(messages);
    messagesRef.current = messages;
    // Follow-up chips show only under a reply this mount started; a reload or a resume shows none.
    // Holds the message ids that predate the latest local send or answer.
    const [followupBaseline, setFollowupBaseline] = useState<ReadonlySet<string> | null>(null);
    const agentSend = agent.send;
    const send = useCallback<typeof agentSend>(
        (...args) => {
            setFollowupBaseline(new Set(messagesRef.current.map((message) => message.id)));
            return agentSend(...args);
        },
        [agentSend],
    );
    const agentRespond = agent.respond;
    const respond = useCallback<typeof agentRespond>(
        (...args) => {
            // Answering continues the waiting reply, so that reply still counts as new.
            setFollowupBaseline(new Set(messagesRef.current.slice(0, -1).map((message) => message.id)));
            return agentRespond(...args);
        },
        [agentRespond],
    );

    // A failed send at the tail never started a turn; the composer and Stop follow the reply before it.
    const lastMessage = messages[latestConversationIndex(messages)];
    const turnState = deriveTurnState({
        status: toAgentTurnStatus(agent),
        activeTurnId: activeTurn(view)?.turnId,
        waitingInputs: pendingInteractions(view),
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
        if (id && isAgentSettled && !isSendBlocked && !isWaitingOnInput) clearLeftMidTurn(id);
    }, [agent.session?.sessionId, isAgentSettled, isSendBlocked, isWaitingOnInput]);

    const stop = () => {
        if (lastMessage?.role === 'assistant' && lastMessage.metadata?.status === 'streaming') {
            setReleasedStreamingMessageId(lastMessage.id);
        }
        // Durable, guarded by the turn the hook is following, and it keeps the
        // local stream attached so the cancelled `turn.settled` can settle the
        // in-flight assistant message. Nothing to do before the first turn has an id.
        if (!agent.session?.sessionId) return;
        void agent.cancel().catch((error: unknown) => {
            // A session that can no longer take the cancel explains itself with the ended notice.
            if (noteSessionEnded(error)) return;
            enqueueSnackbar(error instanceof Error ? error.message : t`Cancel failed.`, { variant: 'error' });
        });
    };

    return {
        agent,
        messages,
        view,
        isAgentSettled,
        mountedStreamIndex,
        isSessionEnded,
        isSessionEndedRef,
        noteSessionEnded,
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

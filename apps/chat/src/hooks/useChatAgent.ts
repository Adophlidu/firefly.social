import type { ChatMessage } from '@dimensiondev/ui/chatToolTypes';
import {
    CHAT_OPENUI_CARDS_HEADER,
    CHAT_RESPONSE_FORMAT_HEADER,
    readChatPreferences,
} from '@dimensiondev/utils/chatPreferences';
import { useLingui } from '@lingui/react/macro';
import { type MessageContent, type SendTurnOptions, SessionStore } from 'eve/client';
import { activeTurn, type SessionView } from 'eve/events';
import type { UseEveAgentReturn } from 'eve/react';
import { type RefObject, useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { EVE_HOST } from '#/constants.js';
import { useEnqueueSnackbar } from '#/hooks/useEnqueueSnackbar.js';
import { useSessionStore } from '#/hooks/useSessionStore.js';
import type { ChatSessionHistory } from '#/lib/api.js';
import { getAuthHeaders } from '#/lib/auth.js';
import {
    createChatMessageProjector,
    isFailedSubmission,
    latestConversationIndex,
    type PendingOptimisticUserTurn,
    setPendingOptimisticUserTurn,
} from '#/lib/chatMessages.js';
import { isClearCommandMessage } from '#/lib/clearCommand.js';
import { clearLeftMidTurn, historyNeedsResume, markLeftMidTurn, wasLeftMidTurn } from '#/lib/historyNeedsResume.js';
import { PRIVATE_SESSION_HEADER } from '#/lib/incognito.js';
import type { ChatModelId } from '#/lib/models.js';
import { isTelegramSession } from '#/lib/sessionChannel.js';
import { isSessionEndedError } from '#/lib/sessionEnded.js';
import {
    canHydrate,
    coveredStreamIndex,
    hasStreamPositions,
    isSettled,
    pendingInteractions,
    toAgentTurnStatus,
} from '#/lib/sessionEvents.js';
import { isContinuationRefused, openContinuation } from '#/lib/threadContinuation.js';
import {
    joinThread,
    segmentTag,
    settleMessages,
    splitTaggedId,
    tagMessages,
    type ThreadSegment,
    toThreadSegments,
} from '#/lib/threadSegments.js';
import { deriveTurnState, type TurnState } from '#/lib/turnState.js';

// Each is an eve upgrade that landed while one message was on its way.
const MAX_CONTINUATIONS_PER_SEND = 3;

/** The eve session a mount is on, and what came before it in the conversation. */
interface MountedThread {
    readonly store: SessionStore;
    /** What the store was hydrated from; null for a blank chat. */
    readonly history: ChatSessionHistory | null;
    readonly tag: string | null;
    readonly streamIndex: number;
    readonly resume: boolean;
    readonly project: ReturnType<typeof createChatMessageProjector>;
    readonly earlier: readonly ThreadSegment[];
}

export interface ContinuedThread {
    readonly from: string;
    readonly to: string;
    readonly created: boolean;
}

interface UseChatAgentOptions {
    initialData: ChatSessionHistory | null;
    /** The threads `initialData` continues, oldest first. */
    earlierData: readonly ChatSessionHistory[];
    latestData: ChatSessionHistory | null;
    isIncognito: boolean;
    selectedModelId: ChatModelId;
    /** `latestData` has turns this mount never resumed into; remount from it. */
    onOutdated: () => void;
    /** A failure other than the session having ended. */
    onError: (error: Error) => void;
    /** The thread moved on to a new session; called before the message goes out there. */
    onContinued: (thread: ContinuedThread) => void;
}

/** A turn of the conversation, as the agent's API addresses it. */
export interface TurnAddress {
    readonly sessionId: string;
    readonly turnId: string;
}

interface ChatAgent extends TurnState {
    agent: SessionStore['snapshot'];
    /** The conversation in the view model the shared chat components render, earlier sessions included. */
    messages: ReturnType<ReturnType<typeof createChatMessageProjector>>;
    /** The sessions before the live one, oldest first. */
    earlier: readonly ThreadSegment[];
    /** The live session's id tag; see `ThreadSegment`. */
    tag: string | null;
    /** What the live session was hydrated from; null for a blank chat. */
    mountedHistory: ChatSessionHistory | null;
    /** Which session and turn a message's `turnId` names. */
    resolveTurn: (turnId: string) => TurnAddress | null;
    /** eve's fold of the session's events: turns, interactions, failures. */
    view: SessionView;
    /** Idle with no open turn, not even one paused on a person. */
    isAgentSettled: boolean;
    /** The stream cursor this mount hydrated up to. */
    mountedStreamIndex: number;
    /**
     * eve refused a send, an answer or the stream because the session can no
     * longer take requests (ended, or left behind by an eve upgrade), and the
     * thread cannot go on in a new one. It stays readable; the person starts a
     * new chat to go on.
     */
    isSessionEnded: boolean;
    /** The session has ended, and the next message goes on in a new one. */
    isContinuable: boolean;
    isSessionEndedRef: RefObject<boolean>;
    /** Records a failure that says the session has ended. Returns whether it was one. */
    noteSessionEnded: (error: unknown) => boolean;
    /**
     * Sends a message, recording which replies predate it for the follow-up
     * chips. When the session turns out to have ended, the message goes to a
     * new session that continues it, and the thread moves there in place.
     */
    send: (
        message: MessageContent,
        options: SendTurnOptions,
        /** What the sent row shows until eve confirms it, when the message has files. */
        optimistic: PendingOptimisticUserTurn | null,
    ) => Promise<void>;
    /** `agent.respond`, recording the same. */
    respond: UseEveAgentReturn['respond'];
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

/** A row for a message eve has not taken in yet, or could not deliver. */
function isUnconfirmed(message: ChatMessage): boolean {
    return message.role === 'user' && (isFailedSubmission(message) || message.metadata?.status === 'submitted');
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
    earlierData,
    latestData,
    isIncognito,
    selectedModelId,
    onOutdated,
    onError,
    onContinued,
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

    const onErrorRef = useRef(onError);
    onErrorRef.current = onError;
    const onContinuedRef = useRef(onContinued);
    onContinuedRef.current = onContinued;
    const threadRef = useRef<MountedThread | null>(null);
    // The store whose session eve said has ended; a thread that moved on has another.
    const [endedStore, setEndedStore] = useState<SessionStore | null>(null);

    const mountThread = (history: ChatSessionHistory | null, earlier: readonly ThreadSegment[]): MountedThread => {
        // Events eve cannot read (saved by eve < 1.0, or from an agent on a newer eve) are
        // dropped, and the thread replays from the stream instead of failing to mount.
        const events = history && canHydrate(history.events) ? history.events : undefined;
        // What eve resumes from and reports as `session.streamIndex` once hydrated.
        const streamIndex = events ? coveredStreamIndex(events) : 0;
        const store = new SessionStore({
            baseUrl: EVE_HOST,
            headers: requestHeaders,
            initialEvents: events,
            initialSession: history ? { sessionId: history.session.sessionId, streamIndex } : undefined,
        });
        store.setCallbacks({
            onError: (error) => {
                if (isSessionEndedError(error)) setEndedStore(store);
                else if (threadRef.current?.store === store) onErrorRef.current(error);
            },
        });
        return {
            store,
            history,
            tag: segmentTag(history?.session),
            streamIndex,
            resume:
                history !== null &&
                (!events || historyNeedsResume(events) || wasLeftMidTurn(history.session.sessionId)),
            project: createChatMessageProjector(),
            earlier,
        };
    };
    // Read once, like every eve option: the events to hydrate and whether to resume.
    const [thread, setThread] = useState(() => mountThread(initialData, toThreadSegments(earlierData)));
    threadRef.current ??= thread;
    const { tag, earlier } = thread;
    const agent = useSessionStore(thread.store, thread.resume);
    const view = agent.view;
    const isAgentSettled = isSettled(agent);
    const isEnded = endedStore === thread.store || isSessionEndedError(agent.error);
    const noteSessionEnded = useCallback((error: unknown) => {
        if (!isSessionEndedError(error)) return false;
        setEndedStore(threadRef.current?.store ?? null);
        return true;
    }, []);

    // Without a resume, turns that landed elsewhere after `initialData` only show
    // up through the fresh `/history`; remount from it while nothing was sent here.
    const mountedStreamIndex = thread.streamIndex;
    const shouldResume = thread.resume;
    useEffect(() => {
        if (shouldResume || !latestData || !isAgentSettled) return;
        // The thread has moved on to another session since.
        if (agent.session?.sessionId !== latestData.session.sessionId) return;
        if (agent.session?.streamIndex !== mountedStreamIndex) return;
        if (!hasStreamPositions(latestData.events)) return;
        if (coveredStreamIndex(latestData.events) > mountedStreamIndex) onOutdated();
    }, [shouldResume, latestData, isAgentSettled, agent.session, mountedStreamIndex, onOutdated]);

    const sentMessages = useMemo(
        () => tagMessages(thread.project(agent.messages, agent.events), tag),
        [thread, agent.messages, agent.events, tag],
    );
    const [isRefused, setIsRefused] = useState(false);
    const [isSending, setIsSending] = useState(false);
    const openedSession = latestData?.session ?? initialData?.session;
    const canContinue =
        !isIncognito &&
        !isRefused &&
        !openedSession?.isArchived &&
        !isTelegramSession(openedSession) &&
        // The agent would be given back what the person cleared.
        !sentMessages.some(isClearCommandMessage) &&
        !earlier.some((segment) => segment.messages.some(isClearCommandMessage));
    const isSessionEndedRef = useRef(false);
    isSessionEndedRef.current = isEnded && !canContinue;
    const canContinueRef = useRef(canContinue);
    canContinueRef.current = canContinue;
    const isContinuable = isEnded && canContinue;
    const liveMessages = useMemo(() => {
        const messages = isContinuable ? settleMessages(sentMessages) : sentMessages;
        const last = messages.at(-1);
        // The first try failed, but the message is still on its way to the new session.
        if (!isSending || !last || !isFailedSubmission(last)) return messages;
        return [...messages.slice(0, -1), { ...last, metadata: { ...last.metadata, status: 'submitted' } }];
    }, [sentMessages, isContinuable, isSending]);
    const liveMessagesRef = useRef(liveMessages);
    liveMessagesRef.current = liveMessages;
    const messages = useMemo(() => joinThread(earlier, liveMessages), [earlier, liveMessages]);
    const messagesRef = useRef(messages);
    messagesRef.current = messages;
    // Follow-up chips show only under a reply this mount started; a reload or a resume shows none.
    // Holds the message ids that predate the latest local send or answer.
    const [followupBaseline, setFollowupBaseline] = useState<ReadonlySet<string> | null>(null);
    const isMountedRef = useRef(false);
    useEffect(() => {
        isMountedRef.current = true;
        return () => {
            isMountedRef.current = false;
        };
    }, []);

    /** The session that goes on from `from`, with everything on screen kept as its earlier part. */
    const continueThread = async (from: MountedThread, reason: unknown): Promise<MountedThread> => {
        const sessionId = from.store.snapshot.session?.sessionId;
        if (!sessionId) throw reason;
        let continuation;
        try {
            continuation = await openContinuation(sessionId, from.history?.session ?? null);
        } catch (error) {
            if (!isContinuationRefused(error)) throw error;
            setIsRefused(true);
            throw reason;
        }
        const { history, skipped, created } = continuation;
        onContinuedRef.current({ from: sessionId, to: history.session.sessionId, created });
        const left: ThreadSegment = {
            sessionId,
            tag: from.tag,
            events: from.store.snapshot.events,
            // The message being sent shows again as the new session's own.
            messages: settleMessages(liveMessagesRef.current.filter((message) => !isUnconfirmed(message))),
        };
        return {
            ...mountThread(history, [...from.earlier, left, ...toThreadSegments(skipped)]),
            // The send opens the stream, and eve takes no send while it resumes.
            resume: false,
        };
    };
    const continueThreadRef = useRef(continueThread);
    continueThreadRef.current = continueThread;

    const cancelTurn = useCallback(
        (store: SessionStore) =>
            store.cancel().catch((error: unknown) => {
                // A session that can no longer take the cancel explains itself with the ended notice.
                if (isSessionEndedError(error)) setEndedStore(store);
                else {
                    enqueueSnackbar(error instanceof Error ? error.message : t`Cancel failed.`, { variant: 'error' });
                }
            }),
        [enqueueSnackbar, t],
    );
    // Stop pressed while a message is going out; the session it ends up in gets the cancel too.
    const isStopRequestedRef = useRef(false);

    const send = useCallback<ChatAgent['send']>(
        async (message, options, optimistic) => {
            setFollowupBaseline(new Set(messagesRef.current.map((item) => item.id)));
            setIsSending(true);
            isStopRequestedRef.current = false;
            try {
                let target = threadRef.current!;
                for (let continued = 0; ; continued += 1) {
                    setPendingOptimisticUserTurn(optimistic);
                    // Queue: the question the old session was paused on did not come along.
                    const sent = target.store.send({
                        ...options,
                        ...(continued ? { turnPolicy: 'queue' } : {}),
                        message,
                    });
                    // In one render with the send, so the sent message never leaves the screen.
                    if (target !== threadRef.current && isMountedRef.current) {
                        threadRef.current = target;
                        setThread(target);
                    }
                    try {
                        await sent;
                        // The person left for another thread meanwhile: delivered, and nothing here follows it.
                        if (target !== threadRef.current) target.store.newSession();
                        else if (continued && isStopRequestedRef.current) void cancelTurn(target.store);
                        return;
                    } catch (error) {
                        if (!isSessionEndedError(error)) throw error;
                        if (!canContinueRef.current || continued >= MAX_CONTINUATIONS_PER_SEND) throw error;
                        target = await continueThreadRef.current(target, error);
                    }
                }
            } finally {
                // A send that never showed its row leaves nothing behind for the next one.
                setPendingOptimisticUserTurn(null);
                setIsSending(false);
            }
        },
        [cancelTurn],
    );
    const respond = useCallback<ChatAgent['respond']>(
        (answers, options) => {
            // Answering continues the waiting reply, so that reply still counts as new.
            setFollowupBaseline(new Set(messagesRef.current.slice(0, -1).map((message) => message.id)));
            return thread.store.send({ ...options, answers });
        },
        [thread],
    );

    // A failed send at the tail never started a turn; the composer and Stop follow the reply before it.
    const lastMessage = messages[latestConversationIndex(messages)];
    const agentStatus = toAgentTurnStatus(agent);
    const isAgentIdle = isContinuable || agentStatus === 'ready' || agentStatus === 'error';
    const turnState = deriveTurnState({
        // A continuable session is done with whatever turn it was in.
        status: isSending && isAgentIdle ? 'submitted' : isContinuable ? 'ready' : agentStatus,
        activeTurnId: isContinuable ? undefined : activeTurn(view)?.turnId,
        waitingInputs: isContinuable ? [] : pendingInteractions(view),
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
        isStopRequestedRef.current = true;
        void cancelTurn(thread.store);
    };

    const rootSessionId = earlier[0]?.sessionId ?? agent.session?.sessionId;
    const resolveTurn = useCallback(
        (turnId: string): TurnAddress | null => {
            const turn = splitTaggedId(turnId);
            const sessionId = turn.tag ?? rootSessionId;
            return sessionId ? { sessionId, turnId: turn.id } : null;
        },
        [rootSessionId],
    );

    return {
        agent,
        messages,
        earlier,
        tag,
        mountedHistory: thread.history,
        resolveTurn,
        view,
        isAgentSettled,
        mountedStreamIndex,
        isSessionEnded: isEnded && !canContinue,
        isContinuable,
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

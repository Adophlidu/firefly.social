'use client';

import '@dimensiondev/ui/ThinkingIndicator.css';

import { EMPTY_LIST } from '@dimensiondev/constants';
import { useChatPreferences } from '@dimensiondev/hooks/useChatPreferences';
import { useThrottledCallback } from '@dimensiondev/hooks/useThrottledCallback';
import { ArrowDownIcon } from '@dimensiondev/icons/ArrowDownIcon';
import type { ChatMessage } from '@dimensiondev/ui/chatToolTypes';
import { IconButton } from '@dimensiondev/ui/IconButton';
import type { MessageFeedback } from '@dimensiondev/ui/MessageActions';
import { MessageQuickNav } from '@dimensiondev/ui/MessageQuickNav';
import { collectMessageSources } from '@dimensiondev/ui/messageSources';
import { MessageSourcesPanel } from '@dimensiondev/ui/MessageSourcesPanel';
import { minimalWindowPart } from '@dimensiondev/ui/minimalActivity';
import { ThinkingIndicator } from '@dimensiondev/ui/ThinkingIndicator';
import { type AgentTurnStatus, hasVisibleContent, resolveStreamFailure } from '@dimensiondev/ui/turnActivity';
import { TurnFailureNotice } from '@dimensiondev/ui/TurnFailureNotice';
import { isOnlyLiveRun } from '@dimensiondev/ui/turnTimeline';
import type { UserMessage } from '@dimensiondev/ui/UserMessage';
import { cn } from '@dimensiondev/utils/cn';
import { useLingui } from '@lingui/react/macro';
import type { SessionStreamEvent } from 'eve/client';
import {
    type ComponentProps,
    Fragment,
    memo,
    type ReactNode,
    useCallback,
    useEffect,
    useLayoutEffect,
    useMemo,
    useRef,
    useState,
} from 'react';

import { AssistantMessage } from '#/components/AssistantMessage.js';
import { ChatUserMessage } from '#/components/ChatUserMessage.js';
import { SelectionAskButton } from '#/components/SelectionAskButton.js';
import { SessionCommandMessage } from '#/components/SessionCommandMessage.js';
import { TimeSeparator } from '#/components/TimeSeparator.js';
import { latestConversationIndex } from '#/lib/chatMessages.js';
import { isSessionCommandMessage, resolveThinkingPlacementAfterClear } from '#/lib/clearCommand.js';
import { isEmbedded, requestHostOpenSources } from '#/lib/iframeBridge.js';
import {
    type MinimalActivityPlacement,
    projectMinimalThread,
    resolveMinimalActivityPlacement,
} from '#/lib/minimalActivityPlacement.js';
import { findQuoteSourceRange, getRangeLineRects, type HighlightRect } from '#/lib/quoteSource.js';
import { riseToBottom } from '#/lib/scrollRise.js';
import { toActivityEvents } from '#/lib/sessionEvents.js';
import type { ThreadSegment } from '#/lib/threadSegments.js';
import {
    collectTurnEndTimes,
    collectUserMessageTimes,
    formatTimeSeparator,
    resolveTimeSeparators,
} from '#/lib/timeSeparators.js';
import {
    getUserTurns,
    MIN_USER_TURNS_FOR_QUICK_NAV,
    resolveActiveTurnIndex,
    shouldShowQuickNav,
    userMessageElementId,
} from '#/lib/userTurns.js';

const FOLLOW_THRESHOLD_PX = 80;
const ACTIVE_TURN_MARKER_PX = 96;

interface MessageListProps {
    messages: readonly ChatMessage[];
    /** The session's raw stream events, for reply and message times and activity timing. */
    events?: readonly SessionStreamEvent[];
    /** The sessions this thread went through before the live one; `messages` includes theirs. */
    earlier?: readonly ThreadSegment[];
    /** The tag the live session's ids carry in `messages`. */
    tag?: string | null;
    status: AgentTurnStatus;
    /** Last agent/resume failure to pin under the thread. Ignored while a turn is in flight. */
    error?: Error;
    onRespond: (response: { requestId: string; optionId?: string; text?: string }) => void;
    /** Creates a public share of the turn that owns this assistant message. */
    onShare?: (turnId: string) => void;
    /** Turn id whose share button should show a spinner, if any. */
    sharingTurnId?: string | null;
    /** True while any share (header or per-message) is in flight. */
    shareDisabled?: boolean;
    onReload: () => void;
    /** Ratings by turn id. */
    feedbackByTurn?: Readonly<Record<string, MessageFeedback>>;
    /** Rates the reply of a turn, or clears it with null; omit to hide the like/dislike buttons. */
    onFeedback?: (turnId: string, feedback: MessageFeedback | null) => void;
    /** Confirmed dislike reason; host PUTs dislike + comment once. Opening the menu alone does not rate. */
    onFeedbackComment?: (turnId: string, comment: string) => void;
    /** eve's session id, threaded down for follow-up suggestions. Null before the first reply names it. */
    sessionId?: string | null;
    /** Sends a follow-up chip as the next user message; omit to hide suggestions entirely (e.g. an archived thread). */
    onSendFollowup?: (text: string) => void;
    /** Opens the credential form from a bind card. */
    onBindCredential?: (name: string, resumeCallback: string | undefined) => void;
    /** Quotes text selected in an assistant reply into the composer; omit to turn it off (e.g. an archived thread). */
    onAskSelection?: (text: string) => void;
    /** Previews a file the user attached; omit to leave attachments inert (e.g. not embedded). */
    onPreviewFile?: ComponentProps<typeof UserMessage>['onPreviewFile'];
    /** Hides regenerate and pending question/approval controls (e.g. a Telegram thread, or over quota). */
    readOnly?: boolean;
    /** Shared snapshots: hide Worked / Think chrome on assistant turns. */
    hideActivityChrome?: boolean;
    /**
     * A streaming reply's preview opens the host's media viewer by itself. Off in the host's mini
     * window, which can only show it by leaving for the full chat; a click on the card still opens it.
     */
    autoOpenPreviews?: boolean;
    /**
     * Shared snapshots: label the first calendar day even when it is today.
     * Later days still get a separator when the calendar day changes (same as live chat).
     */
    showTodayTimeSeparators?: boolean;
    /**
     * Shows a jump-to-tail control when the user scrolls away from the bottom.
     * Lives as a MessageList overlay so scrolling message content cannot paint through it.
     */
    enableScrollToBottom?: boolean;
    /** Pinned at the end of the thread in place of a turn failure, e.g. that the session has ended. */
    notice?: ReactNode;
    className?: string;
}

// Keep a day label that opens the latest question in view with it.
function latestTurnAnchor(userMessage: Element) {
    const previous = userMessage.previousElementSibling;
    return previous?.getAttribute('role') === 'separator' ? previous : userMessage;
}

export const MessageList = memo(function MessageList({
    messages,
    events,
    earlier = EMPTY_LIST,
    tag = null,
    status,
    error,
    onRespond,
    onShare,
    sharingTurnId = null,
    shareDisabled = false,
    onReload,
    feedbackByTurn,
    onFeedback,
    onFeedbackComment,
    sessionId = null,
    onSendFollowup,
    onBindCredential,
    onAskSelection,
    onPreviewFile,
    readOnly = false,
    hideActivityChrome = false,
    autoOpenPreviews = true,
    showTodayTimeSeparators = false,
    enableScrollToBottom = false,
    notice,
    className,
}: MessageListProps) {
    const { t, i18n } = useLingui();
    const containerRef = useRef<HTMLDivElement>(null);
    const contentRef = useRef<HTMLDivElement>(null);
    const lastUserMessageRef = useRef<HTMLDivElement>(null);
    // Blank room under the latest turn so a new question can scroll to the top of the
    // viewport and its reply streams into view below it, instead of opening at the fold.
    const reserveRef = useRef<HTMLDivElement>(null);
    const reserveActiveRef = useRef(false);
    // Follow the live tail unless the user has scrolled away to read earlier content.
    const followingRef = useRef(true);
    const programmaticScrollRef = useRef(false);
    const userScrollingRef = useRef(false);
    // Cancels the push-up animation of a just-sent question; null when none is playing.
    const cancelRiseRef = useRef<(() => void) | null>(null);
    const userTurns = useMemo(() => getUserTurns(messages), [messages]);
    const userMessageCount = userTurns.length;
    const prevUserMessageCount = useRef(userMessageCount);
    const [threadSize, setThreadSize] = useState({ contentHeight: 0, viewportHeight: 0 });
    const showQuickNav = shouldShowQuickNav(userMessageCount, threadSize.contentHeight, threadSize.viewportHeight);
    const [activeTurnIndex, setActiveTurnIndex] = useState(0);
    const [isFollowingBottom, setIsFollowingBottom] = useState(true);
    const jumpingRef = useRef(false);
    // Expand/collapse (Worked, tool rows) grows content in place. Skip the
    // follow-pin for that resize so the row opens downward instead of the tail
    // pulling the header up — especially after a reload when follow starts on.
    const skipPinRef = useRef(false);
    // Line boxes of a clicked quote's source, painted over the reply until the flash ends.
    const [quoteFlash, setQuoteFlash] = useState<{ id: number; rects: HighlightRect[] } | null>(null);
    // Assistant message flashed after History Files' "go to chat".
    // Message whose links the sources panel lists.
    // Scoped to the session so switching threads never resurfaces it.
    // Kept through the drawer's exit transition so the list doesn't empty mid-slide.
    const [sourcesView, setSourcesView] = useState<{
        messageId: string;
        sessionId: string | null;
        open: boolean;
    } | null>(null);
    const messagesRef = useRef(messages);
    messagesRef.current = messages;
    const handleViewSources = useCallback(
        (messageId: string) => {
            // Embedded: the host renders the drawer next to History, outside this iframe's box.
            if (isEmbedded()) {
                const message = messagesRef.current.find((item) => item.id === messageId);
                if (message) requestHostOpenSources(collectMessageSources(message.parts));
                return;
            }
            setSourcesView({ messageId, sessionId, open: true });
        },
        [sessionId],
    );
    const closeSources = useCallback(
        () => setSourcesView((current) => (current ? { ...current, open: false } : current)),
        [],
    );
    const clearSources = useCallback(() => setSourcesView(null), []);
    const userTurnsRef = useRef(userTurns);
    userTurnsRef.current = userTurns;

    const syncFollowing = useCallback((next: boolean) => {
        if (followingRef.current === next) return;
        followingRef.current = next;
        setIsFollowingBottom(next);
    }, []);

    const lastMessage = messages.at(-1);
    // A failed send at the tail does not take the controls away from the reply above it.
    const latestIndex = useMemo(() => latestConversationIndex(messages), [messages]);
    const resolvedFailure = useMemo(
        () => resolveStreamFailure(status, error, lastMessage),
        [status, error, lastMessage],
    );
    // A notice explains the thread's state itself; a failure next to it would repeat it.
    const streamFailure = notice ? null : resolvedFailure;
    const { replyActivity } = useChatPreferences();
    // Shared snapshots and archived threads already strip the activity; they never stream.
    const minimal = replyActivity === 'minimal' && !hideActivityChrome;
    // What each row renders: minimal drops reasoning and background tool calls from assistant rows.
    const visibleMessages = useMemo(() => (minimal ? projectMinimalThread(messages) : messages), [minimal, messages]);
    // Minimal also keeps a settled reply whose content was all activity, so its actions (reload) stay reachable,
    // and a streaming one whose only content is the open run in its one-line window.
    const rendersAssistant = (message: ChatMessage, visibleMessage: ChatMessage | undefined) =>
        hasVisibleContent(visibleMessage) ||
        (minimal &&
            hasVisibleContent(message) &&
            (message.metadata?.status !== 'streaming' || minimalWindowPart(message) !== undefined));
    // Pinned inside the latest reply when it rendered, so it sits above that reply's actions.
    const failureInReply =
        streamFailure !== null &&
        lastMessage?.role === 'assistant' &&
        rendersAssistant(lastMessage, visibleMessages.at(-1));
    const thinkingPlacement = useMemo((): MinimalActivityPlacement | null => {
        if (streamFailure) return null;
        if (minimal) return resolveMinimalActivityPlacement(status, messages);
        const placement = resolveThinkingPlacementAfterClear(status, messages);
        return placement ? { kind: 'thinking', afterIndex: placement.afterIndex } : null;
    }, [streamFailure, minimal, status, messages]);
    const showThinking = thinkingPlacement !== null;
    const thinkingIndicator = <ThinkingIndicator />;

    // Sized directly on the node so a pin in the same frame already sees the new scrollHeight.
    // Shrinks to zero once the reply outgrows the viewport.
    const syncReserve = useCallback(() => {
        const container = containerRef.current;
        const content = contentRef.current;
        const reserve = reserveRef.current;
        if (!container || !content || !reserve) return;
        const userMessage = lastUserMessageRef.current;
        if (!reserveActiveRef.current || !userMessage) {
            reserve.style.height = '0px';
            return;
        }
        const turnHeight =
            content.getBoundingClientRect().bottom - latestTurnAnchor(userMessage).getBoundingClientRect().top;
        reserve.style.height = `${Math.max(0, container.clientHeight - turnHeight)}px`;
    }, []);

    const stopRise = useCallback(() => {
        cancelRiseRef.current?.();
        cancelRiseRef.current = null;
    }, []);

    const pinToBottom = useCallback(() => {
        syncReserve();
        // The push-up already heads for the bottom; a pin would cut it short.
        if (cancelRiseRef.current) return;
        if (!followingRef.current || userScrollingRef.current) return;
        const container = containerRef.current;
        if (!container) return;
        programmaticScrollRef.current = true;
        container.scrollTop = container.scrollHeight;
        programmaticScrollRef.current = false;
    }, [syncReserve]);

    const scrollToBottom = useCallback(() => {
        stopRise();
        syncFollowing(true);
        userScrollingRef.current = false;
        const container = containerRef.current;
        if (!container) return;
        programmaticScrollRef.current = true;
        container.scrollTo({ top: container.scrollHeight, behavior: 'smooth' });
    }, [stopRise, syncFollowing]);

    const syncActiveTurn = useThrottledCallback(() => {
        if (jumpingRef.current) return;
        const container = containerRef.current;
        const turns = userTurnsRef.current;
        if (!container || turns.length < MIN_USER_TURNS_FOR_QUICK_NAV) return;
        const markerY =
            container.getBoundingClientRect().top + Math.min(ACTIVE_TURN_MARKER_PX, container.clientHeight * 0.25);
        const tops = turns.map((turn) => {
            const element = document.getElementById(userMessageElementId(turn.id));
            return element ? element.getBoundingClientRect().top : Number.POSITIVE_INFINITY;
        });
        const atBottom = container.scrollHeight - container.scrollTop - container.clientHeight <= FOLLOW_THRESHOLD_PX;
        const next = resolveActiveTurnIndex(tops, markerY, atBottom);
        setActiveTurnIndex((current) => (current === next ? current : next));
    });

    const syncThreadSize = useThrottledCallback(() => {
        const container = containerRef.current;
        if (!container) return;
        const contentHeight = container.scrollHeight;
        const viewportHeight = container.clientHeight;
        setThreadSize((current) =>
            current.contentHeight === contentHeight && current.viewportHeight === viewportHeight
                ? current
                : { contentHeight, viewportHeight },
        );
    });

    const handleJumpToTurn = useCallback(
        (index: number) => {
            const turn = userTurns[index];
            const container = containerRef.current;
            const target = turn ? document.getElementById(userMessageElementId(turn.id)) : null;
            if (!container || !target) return;

            stopRise();
            jumpingRef.current = true;
            setActiveTurnIndex(index);
            syncFollowing(false);

            const nextTop =
                container.scrollTop + (target.getBoundingClientRect().top - container.getBoundingClientRect().top);
            programmaticScrollRef.current = true;
            container.scrollTo({ top: Math.max(0, nextTop), behavior: 'smooth' });
        },
        [stopRise, syncFollowing, userTurns],
    );

    // Scrolls the quoted passage to the middle of the thread and highlights it once.
    const handleQuoteClick = useCallback(
        (messageId: string, quote: string) => {
            const container = containerRef.current;
            const userMessage = document.getElementById(userMessageElementId(messageId));
            const range = container && userMessage ? findQuoteSourceRange(userMessage, container, quote) : null;
            if (!container || !range) return;

            stopRise();
            syncFollowing(false);
            const rect = range.getBoundingClientRect();
            const offset = Math.max(0, (container.clientHeight - rect.height) / 2);
            const nextTop = container.scrollTop + (rect.top - container.getBoundingClientRect().top) - offset;
            programmaticScrollRef.current = true;
            container.scrollTo({ top: Math.max(0, nextTop), behavior: 'smooth' });
            const content = contentRef.current;
            if (content) setQuoteFlash({ id: Date.now(), rects: getRangeLineRects(range, content) });
        },
        [stopRise, syncFollowing],
    );

    useEffect(() => {
        const container = containerRef.current;
        const content = contentRef.current;
        if (!container || !content || typeof ResizeObserver === 'undefined') return;

        let lastScrollTop = container.scrollTop;
        const onScroll = () => {
            if (!jumpingRef.current) syncActiveTurn();
            const scrollTop = container.scrollTop;
            const scrolledUp = scrollTop < lastScrollTop - 1;
            lastScrollTop = scrollTop;
            if (cancelRiseRef.current) return;
            const distance = container.scrollHeight - scrollTop - container.clientHeight;
            const nearBottom = distance <= FOLLOW_THRESHOLD_PX;
            // Instant pins fire `scroll` synchronously; ignore those so a layout
            // jump mid-stream cannot unstick follow. Smooth "jump to bottom" is
            // async — keep follow on until we arrive (or the user takes over).
            if (programmaticScrollRef.current) {
                if (nearBottom) programmaticScrollRef.current = false;
                return;
            }
            // Any upward scroll off the tail unsticks follow, even inside the threshold;
            // otherwise small wheel steps re-follow and the next pin yanks the view back.
            syncFollowing(scrolledUp && distance > 1 ? false : nearBottom);
            userScrollingRef.current = false;
        };
        const onUserScrollIntent = () => {
            stopRise();
            userScrollingRef.current = true;
            programmaticScrollRef.current = false;
            jumpingRef.current = false;
        };
        const onExpandToggle = (event: Event) => {
            const target = event.target;
            if (!(target instanceof Element) || !target.closest('[data-expand-toggle]')) return;
            skipPinRef.current = true;
            requestAnimationFrame(() => {
                skipPinRef.current = false;
            });
        };
        const onScrollEnd = () => {
            programmaticScrollRef.current = false;
            jumpingRef.current = false;
            syncActiveTurn();
        };
        const observer = new ResizeObserver(() => {
            if (skipPinRef.current) {
                syncReserve();
                skipPinRef.current = false;
                const distance = container.scrollHeight - container.scrollTop - container.clientHeight;
                syncFollowing(distance <= FOLLOW_THRESHOLD_PX);
            } else {
                pinToBottom();
            }
            syncActiveTurn();
            syncThreadSize();
        });
        observer.observe(content);
        observer.observe(container);
        container.addEventListener('scroll', onScroll, { passive: true });
        container.addEventListener('scrollend', onScrollEnd, { passive: true });
        container.addEventListener('wheel', onUserScrollIntent, { passive: true });
        container.addEventListener('touchmove', onUserScrollIntent, { passive: true });
        container.addEventListener('click', onExpandToggle, true);
        return () => {
            observer.disconnect();
            container.removeEventListener('scroll', onScroll);
            container.removeEventListener('scrollend', onScrollEnd);
            container.removeEventListener('wheel', onUserScrollIntent);
            container.removeEventListener('touchmove', onUserScrollIntent);
            container.removeEventListener('click', onExpandToggle, true);
            syncActiveTurn.cancel();
            syncThreadSize.cancel();
        };
    }, [pinToBottom, stopRise, syncActiveTurn, syncFollowing, syncReserve, syncThreadSize]);

    useEffect(() => stopRise, [stopRise]);

    useLayoutEffect(() => {
        if (userMessageCount > prevUserMessageCount.current) {
            syncFollowing(true);
            const container = containerRef.current;
            const userMessage = lastUserMessageRef.current;
            // Later turns: place the new question at the top of the viewport so the
            // reply can fill in below it. Follow stays on, so once that reply grows
            // past the fold we pin again instead of leaving it off-screen.
            if (container && userMessage && userMessageCount > 1) {
                reserveActiveRef.current = true;
                syncReserve();
                stopRise();
                // Only a question sent from here pushes the thread up; one loaded with the history is just shown.
                const sent = messagesRef.current.findLast((message) => message.role === 'user');
                if (sent?.metadata?.status === 'submitted') {
                    cancelRiseRef.current = riseToBottom(container, () => {
                        cancelRiseRef.current = null;
                    });
                } else {
                    const anchor = latestTurnAnchor(userMessage);
                    const nextTop =
                        container.scrollTop +
                        (anchor.getBoundingClientRect().top - container.getBoundingClientRect().top);
                    programmaticScrollRef.current = true;
                    container.scrollTop = nextTop;
                    programmaticScrollRef.current = false;
                }
            } else {
                pinToBottom();
            }
        }
        prevUserMessageCount.current = userMessageCount;
        syncActiveTurn();
        syncThreadSize();
    }, [userMessageCount, pinToBottom, stopRise, syncActiveTurn, syncFollowing, syncReserve, syncThreadSize]);

    // A thread opened from history starts flush with its last reply.
    useLayoutEffect(() => {
        reserveActiveRef.current = false;
        syncReserve();
    }, [syncReserve]);

    // ResizeObserver misses some stream steps — a finished tool row is the same
    // height as a running one, then tokens appear below the fold. Pin on each
    // streaming commit so the tail stays in view across that transition.
    useLayoutEffect(() => {
        if (status !== 'streaming' && status !== 'submitted') return;
        pinToBottom();
        syncThreadSize();
    }, [messages, status, showThinking, thinkingPlacement?.kind, streamFailure, pinToBottom, syncThreadSize]);

    const lastUserIndex = useMemo(() => {
        for (let i = messages.length - 1; i >= 0; i -= 1) {
            if (messages[i].role === 'user') return i;
        }

        return -1;
    }, [messages]);

    const earlierIds = useMemo(
        () => new Set(earlier.flatMap((segment) => segment.messages.map((message) => message.id))),
        [earlier],
    );
    const liveMessages = useMemo(
        () => (earlierIds.size ? messages.filter((message) => !earlierIds.has(message.id)) : messages),
        [earlierIds, messages],
    );
    // Each session's events are read with its own messages: both count turns and parts from zero.
    const earlierTimes = useMemo(
        () => ({
            messages: earlier.flatMap((segment) => [
                ...collectUserMessageTimes(segment.events, segment.messages, segment.tag),
            ]),
            turnEnds: earlier.flatMap((segment) => [...collectTurnEndTimes(segment.events, segment.tag)]),
            activity: earlier.flatMap((segment) => toActivityEvents(segment.events, segment.messages)),
        }),
        [earlier],
    );
    const userMessageTimes = useMemo(
        () => new Map([...earlierTimes.messages, ...collectUserMessageTimes(events, liveMessages, tag)]),
        [earlierTimes, events, liveMessages, tag],
    );
    const activityEvents = useMemo(
        () => [...earlierTimes.activity, ...toActivityEvents(events, liveMessages)],
        [earlierTimes, events, liveMessages],
    );
    const { separators, now } = useMemo(() => {
        const now = Date.now();
        return {
            separators: resolveTimeSeparators(messages, userMessageTimes, now, {
                includeToday: showTodayTimeSeparators,
            }),
            now,
        };
    }, [messages, userMessageTimes, showTodayTimeSeparators]);

    const turnEndTimes = useMemo(
        () => new Map([...earlierTimes.turnEnds, ...collectTurnEndTimes(events, tag)]),
        [earlierTimes, events, tag],
    );
    const replyTime = (turnId: string | undefined) => {
        const time = turnId ? turnEndTimes.get(turnId) : undefined;
        if (time === undefined) return undefined;
        const label = formatTimeSeparator(time, { locale: i18n.locale, now });
        return { label: `${label.day}, ${label.time}`, dateTime: new Date(time).toISOString() };
    };
    // Re-derived from the live message so the list follows any update to its parts.
    const sourcesMessage =
        sourcesView && sourcesView.sessionId === sessionId
            ? messages.find((message) => message.id === sourcesView.messageId)
            : undefined;
    const sourcesParts = sourcesMessage?.parts;
    const sources = useMemo(() => (sourcesParts ? collectMessageSources(sourcesParts) : []), [sourcesParts]);

    const clampedActiveIndex = Math.min(activeTurnIndex, Math.max(0, userMessageCount - 1));

    return (
        <div className={cn('relative isolate min-h-0', className)}>
            <div ref={containerRef} className="overflow-anchor-none h-full overflow-y-auto">
                <div
                    ref={contentRef}
                    className={cn(
                        'chat-transcript relative mx-auto flex w-full min-w-0 max-w-2xl flex-col gap-4',
                        // Room under the last reply so the floating scroll-to-bottom button never covers its text.
                        { 'pb-9': enableScrollToBottom },
                    )}
                >
                    {messages.map((message, index) => {
                        const showThinkingAfter = thinkingPlacement !== null && index === thinkingPlacement.afterIndex;
                        if (message.role === 'user') {
                            const separatorTime = separators.get(message.id);
                            const messageRef = index === lastUserIndex ? lastUserMessageRef : undefined;
                            return (
                                <Fragment key={message.id}>
                                    {separatorTime !== undefined ? (
                                        <TimeSeparator time={separatorTime} now={now} />
                                    ) : null}
                                    {isSessionCommandMessage(message) ? (
                                        <SessionCommandMessage message={message} ref={messageRef} />
                                    ) : (
                                        <ChatUserMessage
                                            message={message}
                                            ref={messageRef}
                                            onQuoteClick={handleQuoteClick}
                                            onPreviewFile={onPreviewFile}
                                        />
                                    )}
                                    {showThinkingAfter ? (
                                        // Minimal has no Worked row; space the reply and its placeholder off the user message.
                                        <div className={cn({ 'mt-4': minimal })}>{thinkingIndicator}</div>
                                    ) : null}
                                </Fragment>
                            );
                        }
                        // eve creates the assistant row on `step.started` with a zero-height
                        // `step-start` part, and may add empty text/reasoning parts before any
                        // tokens. Rendering that row inserts an invisible flex child into this
                        // gap-4 column, adding 16px ahead of the thinking indicator and shifting
                        // it down. Skip until something visible exists so the indicator stays put
                        // until content replaces it.
                        if (!rendersAssistant(message, visibleMessages[index])) return null;
                        // Compact: while the dot waits on the next step, it stands in for the
                        // window's settled call. A row holding only that run would be empty, so drop it.
                        const yieldToolWindow = showThinkingAfter && replyActivity === 'compact';
                        if (yieldToolWindow && isOnlyLiveRun(message)) {
                            return <Fragment key={message.id}>{thinkingIndicator}</Fragment>;
                        }
                        const isLatest = index === latestIndex;
                        const interactive = isLatest && !readOnly;
                        const turnId = message.metadata?.turnId;
                        return (
                            <Fragment key={message.id}>
                                <div
                                    data-assistant-message=""
                                    data-message-id={message.id}
                                    className={cn('relative min-w-0', {
                                        'mt-4': minimal && messages[index - 1]?.role === 'user',
                                    })}
                                >
                                    <AssistantMessage
                                        message={message}
                                        events={activityEvents}
                                        thread={messages}
                                        // HITL keeps the turn open (`turn.paused`) while the tool
                                        // stays `approval-requested`, and a reload can show it either
                                        // way. Gating on status would hide the options of a question
                                        // that is still waiting for a reply.
                                        interactive={interactive}
                                        onRespond={onRespond}
                                        onShare={onShare}
                                        shareLoading={turnId !== undefined && turnId === sharingTurnId}
                                        shareDisabled={shareDisabled ? turnId !== sharingTurnId : false}
                                        onReload={interactive ? onReload : undefined}
                                        feedback={turnId ? (feedbackByTurn?.[turnId] ?? null) : null}
                                        onFeedback={onFeedback}
                                        onFeedbackComment={onFeedbackComment}
                                        sessionId={sessionId}
                                        onSendFollowup={isLatest ? onSendFollowup : undefined}
                                        onBindCredential={onBindCredential}
                                        hideActivityChrome={hideActivityChrome}
                                        autoOpenPreviews={autoOpenPreviews}
                                        replyActivity={replyActivity}
                                        yieldToolWindow={yieldToolWindow}
                                        time={replyTime(turnId)}
                                        onViewSources={handleViewSources}
                                        failure={isLatest && failureInReply ? streamFailure : null}
                                    />
                                </div>
                                {showThinkingAfter ? thinkingIndicator : null}
                            </Fragment>
                        );
                    })}
                    {thinkingPlacement?.afterIndex === -1 ? thinkingIndicator : null}
                    {streamFailure && !failureInReply ? <TurnFailureNotice failure={streamFailure} /> : null}
                    {notice}
                    {quoteFlash ? (
                        <div
                            key={quoteFlash.id}
                            aria-hidden
                            className="pointer-events-none absolute inset-0 animate-[quote-source-flash_2s_ease-out_forwards]"
                            onAnimationEnd={() => setQuoteFlash(null)}
                        >
                            {quoteFlash.rects.map((rect, index) => (
                                <span
                                    key={index}
                                    className="absolute rounded-md bg-[rgb(255_221_0/0.35)]"
                                    style={{
                                        top: rect.top - 2,
                                        left: rect.left - 3,
                                        width: rect.width + 6,
                                        height: rect.height + 4,
                                    }}
                                />
                            ))}
                        </div>
                    ) : null}
                </div>
                {/* The reduced-motion rules in globals.css give every element a transition, which would delay the new height past a pin in the same frame. */}
                <div ref={reserveRef} aria-hidden className="h-0 shrink-0 transition-none" />
            </div>
            {onAskSelection ? <SelectionAskButton containerRef={containerRef} onAsk={onAskSelection} /> : null}
            {showQuickNav ? (
                <MessageQuickNav turns={userTurns} activeIndex={clampedActiveIndex} onJump={handleJumpToTurn} />
            ) : null}
            <MessageSourcesPanel
                open={!!sourcesView?.open && sources.length > 0}
                sources={sources}
                title={t`Sources`}
                closeLabel={t`Close`}
                onClose={closeSources}
                onExited={clearSources}
            />
            {enableScrollToBottom && !isFollowingBottom ? (
                <IconButton
                    icon={ArrowDownIcon}
                    label={t`Scroll to bottom`}
                    shape="circle"
                    // lightBg is translucent in dark mode; tint over the opaque fill instead of replacing it
                    className="absolute bottom-3 left-1/2 z-20 -translate-x-1/2 border border-line bg-primaryBottom text-main shadow-popover hover:bg-primaryBottom hover:bg-[linear-gradient(var(--color-light-bg),var(--color-light-bg))] active:bg-primaryBottom active:bg-[linear-gradient(var(--color-light-bg),var(--color-light-bg))]"
                    onClick={scrollToBottom}
                />
            ) : null}
        </div>
    );
});

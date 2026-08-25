'use client';

import type { ChatMessage, ChatMessagePart, ChatStreamEvent, ChatToolPart } from '@dimensiondev/ui/chatToolTypes';
import { IconButton } from '@dimensiondev/ui/IconButton';
import { ToolCallCard } from '@dimensiondev/ui/ToolCallCard';
import { ToolFeedbackWindow } from '@dimensiondev/ui/ToolFeedbackWindow';
import { toolRowModel } from '@dimensiondev/ui/toolRowModel';
import { TurnActivityGroupRow, TurnActivityRow } from '@dimensiondev/ui/TurnActivityGroup';
import {
    type ActivityGroup,
    buildTurnTimeline,
    featuredToolPart,
    isToolSubgroup,
    type TimelineNode,
    type WorkedItem,
} from '@dimensiondev/ui/turnTimeline';
import { classNames } from '@dimensiondev/utils/classNames';
import { CheckCircleIcon, PauseIcon, PlayIcon, StopIcon, XMarkIcon } from '@heroicons/react/24/outline';
import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';

import {
    CHAT_TOOL_CALL_FIXTURE_COUNT,
    type ChatToolCallScenario,
    createAutoChatToolCallDeck,
    createConfirmChatToolCallDeck,
    type DemoCallAnswer,
    type DemoCallState,
    demoCallToPart,
    pickDuration,
    shuffleDeck,
} from '#/components/catalog/chatToolCallScenarios.js';
import css from '#/components/catalog/ChatToolCallsDemo.module.css';

type DemoPhase = 'adding' | 'paused' | 'completing' | 'worked';

interface DemoCall {
    id: string;
    scenario: ChatToolCallScenario;
    state: DemoCallState;
    startedAt: number;
    resolveAt: number;
    resolvedAt?: number;
    answer?: DemoCallAnswer;
    errorText?: string;
}

const MAX_CONCURRENT = 2;
const MAX_CALLS = 20;
const START_GAP_MS: readonly [number, number] = [700, 1600];
const NEAR_BOTTOM_PX = 48;
const CONFIRM_SCENARIOS = createConfirmChatToolCallDeck();

function nextId(): string {
    return `tool-${Math.random().toString(36).slice(2, 10)}`;
}

function takeNextScenario(deck: ChatToolCallScenario[]): ChatToolCallScenario {
    const next = deck.shift();
    if (next) return next;
    deck.push(...shuffleDeck(createAutoChatToolCallDeck()));
    return deck.shift() ?? createAutoChatToolCallDeck()[0]!;
}

function startCall(scenario: ChatToolCallScenario, now: number): DemoCall {
    return {
        id: nextId(),
        scenario,
        state: 'running',
        startedAt: now,
        resolveAt: now + pickDuration(scenario.durationMs),
    };
}

function settleCall(call: DemoCall, now: number): DemoCall {
    const { outcome } = call.scenario;
    if (outcome === 'approval' || outcome === 'question') {
        return { ...call, state: outcome };
    }
    if (outcome === 'error') return { ...call, state: 'error', resolvedAt: now };
    if (outcome === 'denied') {
        return { ...call, state: 'denied', resolvedAt: now, errorText: call.scenario.errorText ?? 'Denied' };
    }
    return { ...call, state: 'success', resolvedAt: now };
}

function isOpenCall(call: DemoCall): boolean {
    return call.state === 'running' || call.state === 'approval' || call.state === 'question';
}

function isPendingHitl(call: DemoCall): boolean {
    return call.state === 'approval' || call.state === 'question';
}

function abortRunningCalls(calls: readonly DemoCall[], now: number): DemoCall[] {
    return calls.map((call) =>
        call.state === 'running' ? { ...call, state: 'error', resolvedAt: now, errorText: 'Aborted' } : call,
    );
}

const DEMO_SUMMARY = 'Here is a short summary of what those tools found.';

function callsToMessage(calls: readonly DemoCall[], settled: boolean, summary?: string): ChatMessage {
    const parts: ChatMessagePart[] = calls.map(demoCallToPart);
    if (summary) {
        parts.push({ type: 'text', state: settled ? 'done' : 'streaming', text: summary });
    }

    return {
        id: 'demo-turn',
        role: 'assistant',
        metadata: { status: settled ? 'complete' : 'streaming', turnId: 'demo' },
        parts,
    };
}

function callsToEvents(calls: readonly DemoCall[]): ChatStreamEvent[] {
    const events: ChatStreamEvent[] = [];
    for (const call of calls) {
        events.push({
            type: 'actions.requested',
            meta: { at: new Date(call.startedAt).toISOString() },
            data: { actions: [{ callId: call.id }] },
        });
        if (call.resolvedAt !== undefined) {
            events.push({
                type: 'action.result',
                meta: { at: new Date(call.resolvedAt).toISOString() },
                data: { result: { callId: call.id } },
            });
        }
    }

    return events;
}

function workedCount(items: readonly WorkedItem[]): number {
    let count = 0;
    for (const item of items) {
        count += item.type === 'group' ? item.group.count : 1;
    }

    return count;
}

function previousFileFor(part: ChatToolPart, calls: readonly DemoCall[]): string | null {
    if (part.toolName !== 'write_file') return null;
    const call = calls.find((item) => item.id === part.toolCallId);
    return call?.scenario.previousFileContent ?? null;
}

const DemoTimeline = memo(function DemoTimeline({
    timeline,
    interactive,
    isStreaming,
    calls,
    onRespond,
}: {
    timeline: readonly TimelineNode[];
    interactive: boolean;
    isStreaming: boolean;
    calls: readonly DemoCall[];
    onRespond: (response: { requestId: string; optionId?: string; text?: string }) => void;
}) {
    const renderTool = (part: ChatMessagePart, options?: { summaryOnly?: boolean; showPreviewButton?: boolean }) => {
        if (part.type !== 'dynamic-tool') return null;
        return (
            <ToolCallCard
                key={part.toolCallId}
                part={part}
                interactive={interactive}
                isStreaming={isStreaming}
                showPreviewButton={options?.showPreviewButton}
                summaryOnly={options?.summaryOnly}
                previousFileContent={previousFileFor(part, calls)}
                onRespond={onRespond}
            />
        );
    };

    const renderGroupParts = (group: ActivityGroup) =>
        group.parts.map(({ part }) => renderTool(part, { showPreviewButton: false }));

    const renderGrouped = (group: ActivityGroup, key: string, defaultExpanded?: boolean) => {
        const featured = isToolSubgroup(group) ? featuredToolPart(group.parts) : undefined;
        return (
            <TurnActivityGroupRow key={key} group={group} defaultExpanded={featured ? true : defaultExpanded}>
                {featured?.part.type === 'dynamic-tool' ? (
                    <ToolFeedbackWindow
                        part={featured.part}
                        interactive={interactive}
                        isStreaming={isStreaming}
                        previousFileContent={previousFileFor(featured.part, calls)}
                        onRespond={onRespond}
                    />
                ) : (
                    renderGroupParts(group)
                )}
            </TurnActivityGroupRow>
        );
    };

    const renderWorkedItem = (item: WorkedItem, itemIndex: number) => {
        if (item.type === 'part') return renderTool(item.part, { showPreviewButton: false });
        return renderGrouped(item.group, `worked-group:${itemIndex}`, item.group.kind === 'think' ? undefined : true);
    };

    return (
        <div className="flex w-full min-w-0 flex-col gap-4 text-base leading-7 text-main">
            {timeline.map((node, nodeIndex) => {
                switch (node.type) {
                    case 'standalone':
                        if (node.part.type === 'text') {
                            return (
                                <p
                                    key={`text:${nodeIndex}`}
                                    className="whitespace-pre-wrap text-sm leading-5 text-main"
                                >
                                    {node.part.text}
                                </p>
                            );
                        }
                        return renderTool(node.part);
                    case 'group':
                        return renderGrouped(node.group, `group:${nodeIndex}`);
                    case 'worked':
                        return (
                            <TurnActivityRow
                                key={`worked:${nodeIndex}`}
                                kind="worked"
                                running={node.running}
                                count={workedCount(node.items)}
                                fileCount={0}
                                thinkEffort={null}
                                durationMs={node.durationMs}
                                startMs={node.startMs}
                            >
                                {node.items.map((item, itemIndex) => renderWorkedItem(item, itemIndex))}
                            </TurnActivityRow>
                        );
                    default: {
                        const _exhaustive: never = node;
                        return _exhaustive;
                    }
                }
            })}
        </div>
    );
});

/**
 * Catalog driver for the live @dimensiondev/ui tool-call components that
 * apps/chat AssistantMessage also renders. The scheduler only builds an
 * Eve-shaped parts stream; grouping, cards, and HITL chrome come from
 * buildTurnTimeline / ToolCallCard / ToolFeedbackWindow / TurnActivityRow.
 */
export const ChatToolCallsDemo = memo(function ChatToolCallsDemo() {
    const [calls, setCalls] = useState<DemoCall[]>([]);
    const [phase, setPhase] = useState<DemoPhase>('adding');
    const addingRef = useRef(true);
    const callsRef = useRef<DemoCall[]>([]);
    const deckRef = useRef<ChatToolCallScenario[]>(shuffleDeck(createAutoChatToolCallDeck()));
    const nextStartAtRef = useRef(0);
    const scrollerRef = useRef<HTMLDivElement>(null);
    const stickToBottomRef = useRef(true);

    addingRef.current = phase === 'adding';

    const commitCalls = (next: DemoCall[]) => {
        callsRef.current = next;
        setCalls(next);
    };

    const handleRespond = useCallback((response: { requestId: string; optionId?: string; text?: string }) => {
        const callId = response.requestId.startsWith('req-') ? response.requestId.slice(4) : response.requestId;
        const resolvedAt = Date.now();
        nextStartAtRef.current = resolvedAt + 400;
        commitCalls(
            callsRef.current.map((call) => {
                if (call.id !== callId) return call;
                const denied = response.optionId === 'deny';
                return {
                    ...call,
                    state: denied ? 'denied' : 'success',
                    answer: { optionId: response.optionId, text: response.text },
                    errorText: denied ? 'Denied' : undefined,
                    resolvedAt,
                };
            }),
        );
    }, []);

    const handlePause = useCallback(() => {
        setPhase((current) => {
            if (current === 'completing' || current === 'worked') return current;
            return current === 'adding' ? 'paused' : 'adding';
        });
    }, []);

    const handleAbort = useCallback(() => {
        if (phase === 'worked') return;
        commitCalls(abortRunningCalls(callsRef.current, Date.now()));
    }, [phase]);

    const handleComplete = useCallback(() => {
        setPhase((current) => (current === 'adding' || current === 'paused' ? 'completing' : current));
    }, []);

    const handleAddConfirm = useCallback(
        (scenario: ChatToolCallScenario) => {
            if (phase === 'completing' || phase === 'worked') return;
            if (callsRef.current.length >= MAX_CALLS) return;
            if (callsRef.current.some(isPendingHitl)) return;
            const next = [...callsRef.current, startCall(scenario, Date.now())];
            commitCalls(next);
            if (next.length >= MAX_CALLS && addingRef.current) {
                addingRef.current = false;
                setPhase((current) => (current === 'adding' ? 'completing' : current));
            }
        },
        [phase],
    );

    const handleClear = useCallback(() => {
        commitCalls([]);
        setPhase((current) => (current === 'completing' || current === 'worked' ? 'adding' : current));
        nextStartAtRef.current = Date.now() + 400;
    }, []);

    useEffect(() => {
        nextStartAtRef.current = Date.now() + 400;
        const timer = window.setInterval(() => {
            const now = Date.now();
            const current = callsRef.current;
            let next = current.map((call) => {
                if (call.state !== 'running' || call.resolveAt > now) return call;
                return settleCall(call, now);
            });

            const runningCount = next.filter((call) => call.state === 'running').length;
            const awaitingConfirm = next.some(isPendingHitl);
            const canStart =
                addingRef.current &&
                !awaitingConfirm &&
                runningCount < MAX_CONCURRENT &&
                next.length < MAX_CALLS &&
                now >= nextStartAtRef.current;
            if (canStart) {
                next = [...next, startCall(takeNextScenario(deckRef.current), now)];
                nextStartAtRef.current = now + pickDuration(START_GAP_MS);
            }
            if (next.length >= MAX_CALLS && addingRef.current) {
                addingRef.current = false;
                setPhase((current) => (current === 'adding' ? 'completing' : current));
            }
            if (next.length === current.length && next.every((call, index) => call === current[index])) return;
            commitCalls(next);
        }, 200);
        return () => window.clearInterval(timer);
    }, []);

    useEffect(() => {
        if (phase !== 'completing') return;
        if (calls.length === 0) return;
        if (calls.some(isOpenCall)) return;
        setPhase('worked');
    }, [phase, calls]);

    useEffect(() => {
        if (!stickToBottomRef.current) return;
        const scroller = scrollerRef.current;
        if (!scroller) return;
        scroller.scrollTop = scroller.scrollHeight;
    }, [calls, phase]);

    const runningCount = useMemo(() => calls.filter((call) => call.state === 'running').length, [calls]);
    const openCount = useMemo(() => calls.filter(isOpenCall).length, [calls]);
    const seen = useMemo(() => new Set(calls.map((call) => call.scenario.toolName)).size, [calls]);
    const settled = calls.length > 0 && openCount === 0;
    const turnComplete = phase === 'worked' || (phase === 'completing' && settled);
    const summary = turnComplete ? DEMO_SUMMARY : undefined;
    const message = useMemo(() => callsToMessage(calls, turnComplete, summary), [calls, turnComplete, summary]);
    const events = useMemo(() => callsToEvents(calls), [calls]);
    const timeline = useMemo(() => buildTurnTimeline(message, { events }), [message, events]);
    const windowActive = useMemo(() => {
        for (const node of timeline) {
            if (node.type === 'group' && isToolSubgroup(node.group)) return true;
            if (
                node.type === 'worked' &&
                node.items.some((item) => item.type === 'group' && isToolSubgroup(item.group))
            ) {
                return true;
            }
        }

        return false;
    }, [timeline]);

    const onlyWorked = timeline.length > 0 && timeline.every((node) => node.type === 'worked');
    const canPauseOrResume = phase === 'adding' || phase === 'paused';
    const canAbort = phase !== 'worked' && runningCount > 0;
    const canComplete = (phase === 'adding' || phase === 'paused') && calls.length > 0;
    const canClear = calls.length > 0;
    const canAddConfirm =
        phase !== 'completing' && phase !== 'worked' && calls.length < MAX_CALLS && !calls.some(isPendingHitl);
    const statusLabel =
        phase === 'worked' || onlyWorked
            ? 'Worked'
            : windowActive
              ? 'Tool window'
              : phase === 'adding'
                ? 'Adding tools'
                : phase === 'paused'
                  ? 'Paused'
                  : 'Completing';

    return (
        <div className="flex w-full flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs text-second">
                    {statusLabel}
                    {' · '}
                    {calls.length}/{MAX_CALLS} calls
                    {' · '}
                    {phase === 'completing' ? `${openCount} remaining` : `${runningCount} running`}
                    {' · '}
                    {seen} unique tools
                </p>
                <div className="flex items-center">
                    {canPauseOrResume ? (
                        <IconButton
                            tooltip={phase === 'adding' ? 'Pause' : 'Resume'}
                            aria-label={phase === 'adding' ? 'Pause' : 'Resume'}
                            onClick={handlePause}
                        >
                            {phase === 'adding' ? (
                                <PauseIcon className="size-5 text-main" />
                            ) : (
                                <PlayIcon className="size-5 text-main" />
                            )}
                        </IconButton>
                    ) : null}
                    {phase !== 'worked' ? (
                        <IconButton tooltip="Abort" aria-label="Abort" disabled={!canAbort} onClick={handleAbort}>
                            <StopIcon className="size-5 text-danger" />
                        </IconButton>
                    ) : null}
                    {phase !== 'worked' ? (
                        <IconButton
                            tooltip={phase === 'completing' ? 'Completing…' : 'Complete'}
                            aria-label={phase === 'completing' ? 'Completing' : 'Complete'}
                            disabled={!canComplete}
                            onClick={handleComplete}
                        >
                            <CheckCircleIcon className="size-5 text-main" />
                        </IconButton>
                    ) : null}
                    <IconButton tooltip="Clear" aria-label="Clear" disabled={!canClear} onClick={handleClear}>
                        <XMarkIcon className="size-5 text-main" />
                    </IconButton>
                </div>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-xs text-third">Ask to confirm</span>
                {CONFIRM_SCENARIOS.map((scenario) => {
                    const title = toolRowModel(scenario.toolName, scenario.input, undefined, undefined).title;
                    return (
                        <button
                            key={`${scenario.toolName}:${scenario.outcome}`}
                            type="button"
                            disabled={!canAddConfirm}
                            className={classNames(
                                'rounded-full border px-2.5 py-1 text-xs font-medium',
                                canAddConfirm
                                    ? 'border-line text-main hover:bg-lightBg'
                                    : 'cursor-not-allowed border-line text-third opacity-50',
                            )}
                            onClick={() => handleAddConfirm(scenario)}
                        >
                            {title}
                        </button>
                    );
                })}
            </div>
            <div
                ref={scrollerRef}
                className={classNames(
                    css.scroller,
                    'flex max-h-[32rem] w-full flex-col overflow-y-auto rounded-xl border border-secondaryLine bg-primaryBottom p-4',
                )}
                onScroll={() => {
                    const el = scrollerRef.current;
                    if (!el) return;
                    stickToBottomRef.current = el.scrollHeight - el.scrollTop - el.clientHeight < NEAR_BOTTOM_PX;
                }}
            >
                {calls.length === 0 ? (
                    <p className="text-xs text-third">Waiting for the first tool call…</p>
                ) : (
                    <DemoTimeline
                        timeline={timeline}
                        interactive
                        isStreaming={!turnComplete}
                        calls={calls}
                        onRespond={handleRespond}
                    />
                )}
            </div>
            <p className="text-xs text-third">
                Renders the same ToolCallCard, ToolFeedbackWindow, and TurnActivityRow that /chat uses, driven by
                {` ${CHAT_TOOL_CALL_FIXTURE_COUNT} `}
                Eve-shaped fixtures. Auto-play never inserts a confirmation card — pick Sign / Ask above when you want
                one. It stops at {MAX_CALLS} calls, then completes the turn. Grouping comes from buildTurnTimeline: two
                or more consecutive calls of the same tool become a subgroup and use the Tool window. Worked wraps a
                closed mixed run — a pending approval or question splits two runs; Complete waits for in-flight rows,
                then starts a summary (the same close as the agent beginning non-tool content). Pause only stops
                scheduling. Abort fails in-flight rows; Clear drops every part.
            </p>
        </div>
    );
});

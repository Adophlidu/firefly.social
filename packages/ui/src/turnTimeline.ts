import {
    type ChatMessage,
    type ChatMessagePart,
    type ChatReasoningPart,
    type ChatStreamEvent,
    type ChatToolPart,
    hasVisibleText,
} from '#/chatToolTypes.js';
import { isQuestionInputPart } from '#/resolveInputAnswer.js';
import { classifyTool } from '#/toolRowModel.js';

export type ActivityKind =
    | 'think'
    | 'explore'
    | 'edit'
    | 'run'
    | 'preview'
    | 'market'
    | 'chain'
    | 'trade'
    | 'social'
    | 'wallet'
    | 'skill'
    | 'todo'
    | 'other';

export type ThinkEffort = 'brief' | 'normal' | 'high';

export interface TimelinePart {
    readonly index: number;
    readonly part: ChatMessagePart;
}

export interface FeaturedToolPart {
    readonly index: number;
    readonly part: ChatToolPart | ChatReasoningPart;
}

export interface ActivityGroup {
    readonly kind: ActivityKind;
    readonly parts: readonly TimelinePart[];
    readonly running: boolean;
    readonly settled: boolean;
    readonly count: number;
    readonly fileCount: number;
    readonly thinkEffort: ThinkEffort | null;
    readonly durationMs: number | undefined;
    readonly startMs: number | undefined;
}

/** A child of the Worked summary: a merged tool group, or one unwrapped part. */
export type WorkedItem =
    | { readonly type: 'group'; readonly group: ActivityGroup }
    | { readonly type: 'part'; readonly index: number; readonly part: ChatMessagePart };

export type TimelineNode =
    | {
          readonly type: 'worked';
          readonly items: readonly WorkedItem[];
          readonly running: boolean;
          readonly durationMs: number | undefined;
          readonly startMs: number | undefined;
      }
    | {
          readonly type: 'tool-window';
          readonly parts: readonly TimelinePart[];
          readonly featured: FeaturedToolPart;
      }
    | { readonly type: 'group'; readonly group: ActivityGroup }
    | { readonly type: 'standalone'; readonly index: number; readonly part: ChatMessagePart };

const EXPLORE_TOOLS = new Set(['grep', 'glob', 'web_search', 'web_fetch', 'read_file', 'image_context']);

const BRIEF_MS = 3_000;
const HIGH_MS = 15_000;
const BRIEF_CHARS = 240;
const HIGH_CHARS = 2_000;

export function formatDuration(ms: number): string {
    const total = Math.max(0, Math.round(ms / 1000));
    const minutes = Math.floor(total / 60);
    const seconds = total % 60;
    if (minutes === 0) return `${seconds}s`;
    if (seconds === 0) return `${minutes}m`;
    return `${minutes}m ${seconds}s`;
}

/** Hide sub-second / missing spans so the row does not flash a meaningless `0s`. */
export function formatVisibleDuration(ms: number | undefined): string | null {
    if (ms === undefined) return null;
    if (Math.max(0, Math.round(ms / 1000)) === 0) return null;
    return formatDuration(ms);
}

export type SocialNetwork = 'farcaster' | 'lens' | 'x';

function socialNetworkOf(toolName: string): SocialNetwork | null {
    if (toolName.startsWith('farcaster_')) return 'farcaster';
    if (toolName.startsWith('lens_')) return 'lens';
    if (toolName.startsWith('twitter_')) return 'x';
    return null;
}

/** Distinct social platforms in a group (Farcaster / Lens / X), not raw tool-call count. */
export function uniqueSocialNetworks(parts: readonly TimelinePart[]): readonly SocialNetwork[] {
    const seen = new Set<SocialNetwork>();
    const networks: SocialNetwork[] = [];
    for (const { part } of parts) {
        if (part.type !== 'dynamic-tool') continue;
        const network = socialNetworkOf(part.toolName);
        if (!network || seen.has(network)) continue;

        seen.add(network);
        networks.push(network);
    }

    return networks;
}

/**
 * How many social networks this group queried. Falls back to the tool-call
 * count when the tools have no platform prefix (e.g. `search_identity`).
 */
export function countSocialNetworks(parts: readonly TimelinePart[]): number {
    const networks = uniqueSocialNetworks(parts);
    if (networks.length > 0) return networks.length;

    let count = 0;
    for (const { part } of parts) {
        if (part.type === 'dynamic-tool') count += 1;
    }

    return count;
}

/** How many dynamic-tool parts in this group, optionally filtered by tool name. */
export function countToolCalls(parts: readonly TimelinePart[], toolName?: string): number {
    let count = 0;
    for (const { part } of parts) {
        if (part.type !== 'dynamic-tool') continue;

        if (toolName === undefined || part.toolName === toolName) count += 1;
    }

    return count;
}

export function classifyActivity(part: ChatMessagePart): ActivityKind | 'standalone' | null {
    if (part.type === 'step-start') return null;
    if (part.type === 'text') return hasVisibleText(part.text) ? 'standalone' : null;
    if (part.type === 'authorization') return 'standalone';
    if (part.type === 'reasoning') {
        if (part.state === 'streaming' || hasVisibleText(part.text)) return 'think';
        return null;
    }
    if (part.type !== 'dynamic-tool') return null;
    if (isInteractiveTool(part)) return 'standalone';
    return classifyToolActivity(part.toolName);
}

export function classifyToolActivity(toolName: string): ActivityKind {
    if (toolName === 'write_file') return 'edit';
    if (toolName === 'bash') return 'run';
    if (toolName === 'todo') return 'todo';
    if (toolName === 'load_skill') return 'skill';
    if (toolName === 'sandbox_preview') return 'preview';
    if (EXPLORE_TOOLS.has(toolName)) return 'explore';
    const variant = classifyTool(toolName);
    if (variant === 'search' || variant === 'read') return 'explore';
    if (variant === 'others') return 'other';
    return variant;
}

/**
 * Temporary kill switch for the one-line live Tool window. Production
 * call sites pass this so live runs expand as activity groups instead.
 * Tests omit it and keep the window path covered.
 */
export const LIVE_TOOL_WINDOW_ENABLED = false;

export function buildTurnTimeline(
    message: ChatMessage,
    options: { events?: readonly ChatStreamEvent[]; nowMs?: number; liveToolWindow?: boolean } = {},
): TimelineNode[] {
    const times = indexActivityTimes(options.events);
    const nowMs = options.nowMs;
    const liveToolWindow = options.liveToolWindow ?? true;
    const turnId = message.metadata?.turnId;
    const groups: ActivityGroup[] = [];
    const nodes: TimelineNode[] = [];
    let buffer: TimelinePart[] = [];
    let bufferKind: ActivityKind | null = null;

    const flushGroups = (wrap: boolean) => {
        if (bufferKind && buffer.length > 0) {
            groups.push(toActivityGroup(bufferKind, buffer, times, nowMs, turnId));
            buffer = [];
            bufferKind = null;
        }
        if (groups.length === 0) return;
        const closed = wrap && groups.every((group) => group.settled);
        if (closed && shouldWrapAsWorked(groups)) {
            nodes.push(toWorkedNode(groups.slice(), times, nowMs, turnId));
        } else if (closed) {
            for (const group of groups) nodes.push(toGroupOrPart(group));
        } else {
            nodes.push(...partitionLiveRun(groups, times, nowMs, turnId, liveToolWindow));
        }
        groups.length = 0;
    };

    for (const [index, part] of message.parts.entries()) {
        const classified = classifyActivity(part);
        if (classified === null) continue;
        if (classified === 'standalone') {
            flushGroups(closesToolWindow(part) || isTurnSettled(message));
            nodes.push({ type: 'standalone', index, part });
            continue;
        }
        if (bufferKind && classified !== bufferKind) {
            groups.push(toActivityGroup(bufferKind, buffer, times, nowMs, turnId));
            buffer = [];
        }
        bufferKind = classified;
        buffer.push({ index, part });
    }

    flushGroups(isTurnSettled(message));
    return nodes;
}

/**
 * A tool-call window closes when every call inside has settled and no
 * further call will join. Reasoning counts as a call, so it stays in the
 * window. The window closes when HITL splits the stream, the turn is
 * done, or the agent starts non-tool content (the summary reply, or an
 * authorization card).
 */
function closesToolWindow(part: ChatMessagePart): boolean {
    if (part.type === 'text') return hasVisibleText(part.text);
    if (part.type === 'authorization') return true;
    if (part.type === 'dynamic-tool') return isInteractiveTool(part);
    return false;
}

function isInteractiveTool(part: ChatToolPart): boolean {
    if (isQuestionInputPart(part)) return true;
    if (part.state === 'approval-requested' || part.state === 'approval-responded') return true;
    return Boolean(part.toolMetadata?.eve?.inputRequest);
}

function isTurnSettled(message: ChatMessage): boolean {
    const status = message.metadata?.status;
    return status === 'complete' || status === 'failed';
}

function isWindowCall(part: ChatMessagePart): boolean {
    return part.type === 'dynamic-tool' || part.type === 'reasoning';
}

function shouldWrapAsWorked(groups: readonly ActivityGroup[]): boolean {
    if (groups.length < 2) return false;
    let callCount = 0;
    for (const group of groups) {
        for (const { part } of group.parts) {
            if (isWindowCall(part)) callCount += 1;
        }
    }

    return callCount > 1;
}

export function isToolIncomplete(part: ChatMessagePart): boolean {
    return part.type === 'dynamic-tool' && (part.state === 'input-streaming' || part.state === 'input-available');
}

function isStreamingReasoning(part: ChatMessagePart): part is ChatReasoningPart {
    return part.type === 'reasoning' && part.state === 'streaming';
}

/** Incomplete tools, then streaming reasoning; among equals, later parts-index wins. */
export function featuredToolPart(parts: readonly TimelinePart[]): FeaturedToolPart | undefined {
    let featured: FeaturedToolPart | undefined;
    for (const { index, part } of parts) {
        if (part.type !== 'dynamic-tool' && !isStreamingReasoning(part)) continue;
        const candidate = { index, part };
        if (!featured || compareFeatured(candidate, featured) < 0) featured = candidate;
    }

    return featured;
}

function featuredRank(part: FeaturedToolPart['part']): number {
    if (part.type === 'dynamic-tool' && isToolIncomplete(part)) return 0;
    if (isStreamingReasoning(part)) return 1;
    return 2;
}

function compareFeatured(a: FeaturedToolPart, b: FeaturedToolPart): number {
    const rankDiff = featuredRank(a.part) - featuredRank(b.part);
    if (rankDiff !== 0) return rankDiff;
    return b.index - a.index;
}

/**
 * Keep the open window as one node. Reasoning counts as a call, same as
 * a tool, so two or more calls collapse to a one-line featured window
 * and later tools can still join; a single call stays its activity row.
 * The featured line is the newest incomplete tool, or Thinking… when
 * reasoning is the live activity. Worked is not emitted here — the
 * window is still open.
 */
function partitionLiveRun(
    run: readonly ActivityGroup[],
    times: ActivityTimes,
    nowMs: number | undefined,
    turnId: string | undefined,
    liveToolWindow: boolean,
): TimelineNode[] {
    const parts: TimelinePart[] = [];
    for (const group of run) {
        for (const item of group.parts) parts.push(item);
    }

    const featured = liveToolWindow && parts.length >= 2 ? featuredToolPart(parts) : undefined;
    if (featured) {
        return [{ type: 'tool-window', parts, featured }];
    }

    return regroupParts(parts, times, nowMs, turnId).map(toGroupOrPart);
}

/**
 * A one-tool group is the ToolCallCard itself. Wrapping it as Edit /
 * Explore / … adds a collapse row with no extra information. Think
 * stays a group even when it has a single reasoning part — that row is
 * the only header the body has.
 */
export function isSingleToolGroup(group: ActivityGroup): boolean {
    return group.parts.length === 1 && countToolCalls(group.parts) === 1;
}

function toGroupOrPart(group: ActivityGroup): Extract<TimelineNode, { type: 'group' | 'standalone' }> {
    if (isSingleToolGroup(group)) {
        const only = group.parts[0]!;
        return { type: 'standalone', index: only.index, part: only.part };
    }
    return { type: 'group', group };
}

function regroupParts(
    parts: readonly TimelinePart[],
    times: ActivityTimes,
    nowMs: number | undefined,
    turnId: string | undefined,
): ActivityGroup[] {
    const groups: ActivityGroup[] = [];
    let buffer: TimelinePart[] = [];
    let bufferKind: ActivityKind | null = null;

    const flush = () => {
        if (!bufferKind || buffer.length === 0) return;
        groups.push(toActivityGroup(bufferKind, buffer, times, nowMs, turnId));
        buffer = [];
        bufferKind = null;
    };

    for (const item of parts) {
        const classified = classifyActivity(item.part);
        if (classified === null || classified === 'standalone') {
            flush();
            continue;
        }
        if (bufferKind && classified !== bufferKind) flush();
        bufferKind = classified;
        buffer.push(item);
    }

    flush();
    return groups;
}

function isPartRunning(part: ChatMessagePart): boolean {
    if (part.type === 'text' || part.type === 'reasoning') return part.state === 'streaming';
    if (part.type === 'dynamic-tool') return isToolIncomplete(part);
    return part.type === 'authorization' && part.state === 'required';
}

function toolTargetPath(input: unknown): string | undefined {
    if (!input || typeof input !== 'object') return undefined;
    const record = input as Record<string, unknown>;
    for (const key of ['path', 'file_path', 'filePath', 'target_file']) {
        const value = record[key];
        if (typeof value === 'string' && value.trim()) return value;
    }

    return undefined;
}

function uniqueFileCount(parts: readonly TimelinePart[]): number {
    const paths = new Set<string>();
    for (const { part } of parts) {
        if (part.type !== 'dynamic-tool') continue;
        const path = toolTargetPath(part.input);
        if (path) paths.add(path);
    }

    return paths.size;
}

function reasoningLength(parts: readonly TimelinePart[]): number {
    let length = 0;
    for (const { part } of parts) {
        if (part.type === 'reasoning') length += part.text.length;
    }

    return length;
}

export function resolveThinkEffort(durationMs: number | undefined, textLength: number): ThinkEffort {
    if (durationMs !== undefined) {
        if (durationMs < BRIEF_MS) return 'brief';
        if (durationMs >= HIGH_MS) return 'high';
        return 'normal';
    }
    if (textLength < BRIEF_CHARS) return 'brief';
    if (textLength >= HIGH_CHARS) return 'high';
    return 'normal';
}

interface Span {
    startMs: number;
    endMs?: number;
}

interface ActivityTimes {
    tools: Map<string, Span>;
    reasoning: Map<string, Span>;
}

function parseTime(at: string | undefined): number | undefined {
    if (!at) return undefined;
    const value = Date.parse(at);
    return Number.isFinite(value) ? value : undefined;
}

function rememberStart(map: Map<string, Span>, key: string, at: string | undefined) {
    const startMs = parseTime(at);
    if (startMs === undefined || map.has(key)) return;
    map.set(key, { startMs });
}

function rememberEnd(map: Map<string, Span>, key: string, at: string | undefined) {
    const endMs = parseTime(at);
    if (endMs === undefined) return;
    const current = map.get(key);
    if (current) {
        current.endMs = endMs;
        return;
    }
    map.set(key, { startMs: endMs, endMs });
}

function indexActivityTimes(events: readonly ChatStreamEvent[] | undefined): ActivityTimes {
    const times: ActivityTimes = { tools: new Map(), reasoning: new Map() };
    if (!events) return times;

    for (const event of events) {
        const at = event.meta?.at;
        if (event.type === 'actions.requested') {
            for (const action of event.data?.actions ?? []) {
                rememberStart(times.tools, action.callId, at);
            }
        } else if (event.type === 'action.result') {
            const callId = event.data?.result?.callId;
            if (callId) rememberEnd(times.tools, callId, at);
        } else if (event.type === 'reasoning.appended') {
            const turnId = event.data?.turnId;
            const stepIndex = event.data?.stepIndex;
            if (turnId === undefined || stepIndex === undefined) continue;
            rememberStart(times.reasoning, `${turnId}:${stepIndex}`, at);
        } else if (event.type === 'reasoning.completed') {
            const turnId = event.data?.turnId;
            const stepIndex = event.data?.stepIndex;
            if (turnId === undefined || stepIndex === undefined) continue;
            rememberEnd(times.reasoning, `${turnId}:${stepIndex}`, at);
        }
    }

    return times;
}

function partSpan(part: ChatMessagePart, turnId: string | undefined, times: ActivityTimes): Span | undefined {
    if (part.type === 'dynamic-tool') return times.tools.get(part.toolCallId);
    if (part.type !== 'reasoning' || turnId === undefined || part.stepIndex === undefined) return undefined;
    return times.reasoning.get(`${turnId}:${part.stepIndex}`);
}

function groupSpan(
    parts: readonly TimelinePart[],
    turnId: string | undefined,
    times: ActivityTimes,
    running: boolean,
    nowMs: number | undefined,
): { startMs: number | undefined; durationMs: number | undefined } {
    let startMs: number | undefined;
    let endMs: number | undefined;
    for (const { part } of parts) {
        const span = partSpan(part, turnId, times);
        if (!span) continue;
        startMs = startMs === undefined ? span.startMs : Math.min(startMs, span.startMs);
        const partEnd = span.endMs;
        if (partEnd !== undefined) endMs = endMs === undefined ? partEnd : Math.max(endMs, partEnd);
    }

    if (startMs === undefined) return { startMs: undefined, durationMs: undefined };
    const resolvedEnd = running ? nowMs : endMs;
    if (resolvedEnd === undefined) return { startMs, durationMs: undefined };
    return { startMs, durationMs: Math.max(0, resolvedEnd - startMs) };
}

function toActivityGroup(
    kind: ActivityKind,
    parts: readonly TimelinePart[],
    times: ActivityTimes,
    nowMs: number | undefined,
    turnId: string | undefined,
): ActivityGroup {
    const running = parts.some(({ part }) => isPartRunning(part));
    const { startMs, durationMs } = groupSpan(parts, turnId, times, running, nowMs);
    const fileCount = uniqueFileCount(parts);
    return {
        kind,
        parts,
        running,
        settled: !running,
        count: parts.length,
        fileCount,
        thinkEffort: kind === 'think' ? resolveThinkEffort(durationMs, reasoningLength(parts)) : null,
        durationMs,
        startMs,
    };
}

function toWorkedNode(
    groups: readonly ActivityGroup[],
    times: ActivityTimes,
    nowMs: number | undefined,
    turnId: string | undefined,
): Extract<TimelineNode, { type: 'worked' }> {
    const running = groups.some((group) => group.running);
    let startMs: number | undefined;
    let endMs: number | undefined;
    for (const group of groups) {
        if (group.startMs !== undefined) {
            startMs = startMs === undefined ? group.startMs : Math.min(startMs, group.startMs);
        }
        if (group.startMs !== undefined && group.durationMs !== undefined) {
            const groupEnd = group.startMs + group.durationMs;
            endMs = endMs === undefined ? groupEnd : Math.max(endMs, groupEnd);
        }
    }

    const durationMs = startMs !== undefined && endMs !== undefined ? Math.max(0, endMs - startMs) : undefined;
    return {
        type: 'worked',
        items: flattenWorkedItems(groups, times, nowMs, turnId),
        running,
        durationMs,
        startMs,
    };
}

/**
 * Under Worked, a secondary group is only worth the extra nest when it
 * merges two or more consecutive calls of the same tool. A single tool
 * row already has its own label, so wrapping it as Explore / Edit / …
 * just adds a useless layer.
 */
function flattenWorkedItems(
    groups: readonly ActivityGroup[],
    times: ActivityTimes,
    nowMs: number | undefined,
    turnId: string | undefined,
): WorkedItem[] {
    const items: WorkedItem[] = [];
    for (const group of groups) {
        if (countToolCalls(group.parts) === 0) {
            items.push({ type: 'group', group });
            continue;
        }

        let run: TimelinePart[] = [];
        let runToolName: string | null = null;
        const flushRun = () => {
            if (run.length === 0) return;
            if (run.length === 1) {
                const only = run[0]!;
                items.push({ type: 'part', index: only.index, part: only.part });
            } else {
                items.push({ type: 'group', group: toActivityGroup(group.kind, run, times, nowMs, turnId) });
            }
            run = [];
            runToolName = null;
        };

        for (const item of group.parts) {
            const toolName = item.part.type === 'dynamic-tool' ? item.part.toolName : null;
            if (toolName === null) {
                flushRun();
                items.push({ type: 'part', index: item.index, part: item.part });
                continue;
            }
            if (runToolName !== null && toolName !== runToolName) flushRun();
            runToolName = toolName;
            run.push(item);
        }

        flushRun();
    }

    return items;
}

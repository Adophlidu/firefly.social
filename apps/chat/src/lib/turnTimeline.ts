import type { EveDynamicToolPart, EveMessage, EveMessagePart, MessageStreamEvent } from 'eve/client';

import { isQuestionInputPart } from '#/lib/resolveInputAnswer.js';
import { classifyTool } from '#/lib/toolRowModel.js';
import { hasVisibleText } from '#/lib/turnActivity.js';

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
    readonly part: EveMessagePart;
}

export interface FeaturedToolPart {
    readonly index: number;
    readonly part: EveDynamicToolPart;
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
    | { readonly type: 'part'; readonly index: number; readonly part: EveMessagePart };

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
    | { readonly type: 'standalone'; readonly index: number; readonly part: EveMessagePart };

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

export function classifyActivity(part: EveMessagePart): ActivityKind | 'standalone' | null {
    if (part.type === 'step-start') return null;
    if (part.type === 'text') return hasVisibleText(part.text) ? 'standalone' : null;
    if (part.type === 'authorization') return 'standalone';
    if (part.type === 'reasoning') return hasVisibleText(part.text) ? 'think' : null;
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

export function buildTurnTimeline(
    message: EveMessage,
    options: { events?: readonly MessageStreamEvent[]; nowMs?: number } = {},
): TimelineNode[] {
    const times = indexActivityTimes(options.events);
    const nowMs = options.nowMs;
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
        if (wrap && shouldWrapAsWorked(groups) && groups.every((group) => group.settled)) {
            nodes.push(toWorkedNode(groups.slice(), times, nowMs, turnId));
        } else {
            nodes.push(...toLiveActivityNodes(groups));
        }
        groups.length = 0;
    };

    for (const [index, part] of message.parts.entries()) {
        const classified = classifyActivity(part);
        if (classified === null) continue;
        if (classified === 'standalone') {
            const wrap = part.type === 'text' || isTurnSettled(message);
            flushGroups(wrap);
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

function isInteractiveTool(part: EveDynamicToolPart): boolean {
    if (isQuestionInputPart(part)) return true;
    if (part.state === 'approval-requested' || part.state === 'approval-responded') return true;
    return Boolean(part.toolMetadata?.eve?.inputRequest);
}

function isTurnSettled(message: EveMessage): boolean {
    const status = message.metadata?.status;
    return status === 'complete' || status === 'failed';
}

function shouldWrapAsWorked(groups: readonly ActivityGroup[]): boolean {
    if (groups.length < 2) return false;
    let toolCount = 0;
    for (const group of groups) {
        for (const { part } of group.parts) {
            if (part.type === 'dynamic-tool') toolCount += 1;
        }
    }

    return toolCount > 1;
}

export function isToolIncomplete(part: EveMessagePart): boolean {
    return part.type === 'dynamic-tool' && (part.state === 'input-streaming' || part.state === 'input-available');
}

/** Incomplete first; among equals, later parts-index wins. */
export function featuredToolPart(parts: readonly TimelinePart[]): FeaturedToolPart | undefined {
    let featured: FeaturedToolPart | undefined;
    for (const { index, part } of parts) {
        if (part.type !== 'dynamic-tool') continue;
        const candidate = { index, part };
        if (!featured || compareFeatured(candidate, featured) < 0) featured = candidate;
    }

    return featured;
}

function compareFeatured(a: FeaturedToolPart, b: FeaturedToolPart): number {
    const aOpen = isToolIncomplete(a.part);
    const bOpen = isToolIncomplete(b.part);
    if (aOpen !== bOpen) return aOpen ? -1 : 1;
    return b.index - a.index;
}

/**
 * While consecutive tools are in flight, collapse them into one one-line
 * window. Think rows stay in stream order and split the run.
 */
function toLiveActivityNodes(groups: readonly ActivityGroup[]): TimelineNode[] {
    const nodes: TimelineNode[] = [];
    let run: ActivityGroup[] = [];

    const flushRun = () => {
        if (run.length === 0) return;
        const parts = collectToolParts(run);
        const anyRunning = run.some((group) => group.running);
        const featured = parts.length >= 2 && anyRunning ? featuredToolPart(parts) : undefined;
        if (featured) {
            nodes.push({ type: 'tool-window', parts, featured });
        } else {
            for (const group of run) nodes.push({ type: 'group', group });
        }
        run = [];
    };

    for (const group of groups) {
        if (group.kind === 'think') {
            flushRun();
            nodes.push({ type: 'group', group });
            continue;
        }
        run.push(group);
    }

    flushRun();
    return nodes;
}

function collectToolParts(groups: readonly ActivityGroup[]): TimelinePart[] {
    const parts: TimelinePart[] = [];
    for (const group of groups) {
        for (const item of group.parts) {
            if (item.part.type === 'dynamic-tool') parts.push(item);
        }
    }

    return parts;
}

function isPartRunning(part: EveMessagePart): boolean {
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

function indexActivityTimes(events: readonly MessageStreamEvent[] | undefined): ActivityTimes {
    const times: ActivityTimes = { tools: new Map(), reasoning: new Map() };
    if (!events) return times;

    for (const event of events) {
        if (event.type === 'actions.requested') {
            for (const action of event.data.actions) {
                rememberStart(times.tools, action.callId, event.meta.at);
            }
        } else if (event.type === 'action.result') {
            rememberEnd(times.tools, event.data.result.callId, event.meta.at);
        } else if (event.type === 'reasoning.appended') {
            rememberStart(times.reasoning, `${event.data.turnId}:${event.data.stepIndex}`, event.meta.at);
        } else if (event.type === 'reasoning.completed') {
            rememberEnd(times.reasoning, `${event.data.turnId}:${event.data.stepIndex}`, event.meta.at);
        }
    }

    return times;
}

function partSpan(part: EveMessagePart, turnId: string | undefined, times: ActivityTimes): Span | undefined {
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

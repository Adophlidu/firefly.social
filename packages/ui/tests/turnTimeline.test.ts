import type { ChatToolPart, ChatMessage, ChatStreamEvent } from '#/chatToolTypes.js';
import { describe, expect, it } from 'vitest';

import {
    buildTurnTimeline,
    classifyToolActivity,
    countSocialNetworks,
    countToolCalls,
    featuredToolPart,
    formatDuration,
    formatVisibleDuration,
    isOnlyLiveRun,
    isSingleToolGroup,
    isToolIncomplete,
    isToolSubgroup,
    resolveThinkEffort,
    type TimelineNode,
    uniqueSocialNetworks,
} from '#/turnTimeline.js';

function describeWorked(node: Extract<TimelineNode, { type: 'worked' }>) {
    return node.items.map((item) => {
        if (item.type === 'group') {
            return { type: 'group' as const, kind: item.group.kind, count: item.group.count };
        }
        return {
            type: 'part' as const,
            toolName: item.part.type === 'dynamic-tool' ? item.part.toolName : item.part.type,
        };
    });
}

function assistant(
    parts: ChatMessage['parts'],
    status: NonNullable<ChatMessage['metadata']>['status'] = 'streaming',
): ChatMessage {
    return { id: 'a1', role: 'assistant', metadata: { status, turnId: 'turn-1' }, parts };
}

function tool(
    toolName: string,
    state: ChatToolPart['state'],
    extra: { toolCallId?: string; input?: Record<string, unknown> } = {},
): ChatToolPart {
    const toolCallId = extra.toolCallId ?? `${toolName}-1`;
    const input = extra.input ?? {};
    if (state === 'input-streaming') {
        return { type: 'dynamic-tool', toolCallId, toolName, state, input: undefined };
    }
    if (state === 'input-available') {
        return { type: 'dynamic-tool', toolCallId, toolName, state, input };
    }
    if (state === 'output-available') {
        return { type: 'dynamic-tool', toolCallId, toolName, state, input, output: { ok: true } };
    }
    throw new Error(`unused tool state ${state}`);
}

describe('classifyToolActivity', () => {
    it('maps search/read tools to explore and writes to edit', () => {
        expect(classifyToolActivity('grep')).toBe('explore');
        expect(classifyToolActivity('read_file')).toBe('explore');
        expect(classifyToolActivity('web_search')).toBe('explore');
        expect(classifyToolActivity('write_file')).toBe('edit');
        expect(classifyToolActivity('bash')).toBe('run');
        expect(classifyToolActivity('todo')).toBe('todo');
        expect(classifyToolActivity('sandbox_preview')).toBe('preview');
        expect(classifyToolActivity('load_skill')).toBe('skill');
        expect(classifyToolActivity('eve:load-skill')).toBe('skill');
        expect(classifyToolActivity('eve__skill')).toBe('skill');
        expect(classifyToolActivity('firefly_wallet_list')).toBe('wallet');
    });
});

describe('isSingleToolGroup', () => {
    it('is true for one dynamic-tool part', () => {
        expect(
            isSingleToolGroup({
                kind: 'edit',
                parts: [{ index: 0, part: tool('write_file', 'output-available') }],
                running: false,
                settled: true,
                count: 1,
                fileCount: 1,
                thinkEffort: null,
                durationMs: 1_100,
                startMs: undefined,
            }),
        ).toBe(true);
    });

    it('is false for two tools or a think row', () => {
        expect(
            isSingleToolGroup({
                kind: 'explore',
                parts: [
                    { index: 0, part: tool('grep', 'output-available', { toolCallId: 'g1' }) },
                    { index: 1, part: tool('read_file', 'output-available', { toolCallId: 'r1' }) },
                ],
                running: false,
                settled: true,
                count: 2,
                fileCount: 0,
                thinkEffort: null,
                durationMs: 8_000,
                startMs: undefined,
            }),
        ).toBe(false);
        expect(
            isSingleToolGroup({
                kind: 'think',
                parts: [{ index: 0, part: { type: 'reasoning', state: 'done', text: 'Need a write.' } }],
                running: false,
                settled: true,
                count: 1,
                fileCount: 0,
                thinkEffort: 'brief',
                durationMs: 800,
                startMs: undefined,
            }),
        ).toBe(false);
    });
});

describe('formatDuration', () => {
    it('formats seconds and minutes compactly', () => {
        expect(formatDuration(0)).toBe('0s');
        expect(formatDuration(1_200)).toBe('1s');
        expect(formatDuration(12_000)).toBe('12s');
        expect(formatDuration(60_000)).toBe('1m');
        expect(formatDuration(65_000)).toBe('1m 5s');
    });
});

describe('formatVisibleDuration', () => {
    it('hides missing and sub-second spans', () => {
        expect(formatVisibleDuration(undefined)).toBeNull();
        expect(formatVisibleDuration(0)).toBeNull();
        expect(formatVisibleDuration(400)).toBeNull();
        expect(formatVisibleDuration(1_200)).toBe('1s');
    });
});

describe('countSocialNetworks', () => {
    it('counts distinct platforms, not tool calls', () => {
        const parts = [
            { index: 0, part: tool('farcaster_get_cast_search', 'output-available', { toolCallId: 'f1' }) },
            { index: 1, part: tool('lens_get_posts_by_author', 'output-available', { toolCallId: 'l1' }) },
            { index: 2, part: tool('lens_get_profile', 'output-available', { toolCallId: 'l2' }) },
        ];
        expect(uniqueSocialNetworks(parts)).toEqual(['farcaster', 'lens']);
        expect(countSocialNetworks(parts)).toBe(2);
    });

    it('falls back to the tool-call count when there is no platform prefix', () => {
        const parts = [
            { index: 0, part: tool('search_identity', 'output-available', { toolCallId: 's1' }) },
            { index: 1, part: tool('search_identity', 'output-available', { toolCallId: 's2' }) },
        ];
        expect(countSocialNetworks(parts)).toBe(2);
    });
});

describe('countToolCalls', () => {
    it('counts etherscan_request calls in a chain group', () => {
        const parts = [
            { index: 0, part: tool('etherscan_request', 'output-available', { toolCallId: 'e1' }) },
            { index: 1, part: tool('etherscan_request', 'output-available', { toolCallId: 'e2' }) },
        ];
        expect(countToolCalls(parts, 'etherscan_request')).toBe(2);
        expect(countToolCalls(parts)).toBe(2);
    });
});

describe('isToolSubgroup', () => {
    it('is true for two or more consecutive calls of the same tool', () => {
        expect(
            isToolSubgroup({
                kind: 'explore',
                parts: [
                    { index: 0, part: tool('read_file', 'output-available', { toolCallId: 'r1' }) },
                    { index: 1, part: tool('read_file', 'output-available', { toolCallId: 'r2' }) },
                ],
                running: false,
                settled: true,
                count: 2,
                fileCount: 0,
                thinkEffort: null,
                durationMs: 8_000,
                startMs: undefined,
            }),
        ).toBe(true);
    });

    it('is false for mixed tools, think, todo, or unwrapped kinds', () => {
        expect(
            isToolSubgroup({
                kind: 'explore',
                parts: [
                    { index: 0, part: tool('grep', 'output-available', { toolCallId: 'g1' }) },
                    { index: 1, part: tool('read_file', 'output-available', { toolCallId: 'r1' }) },
                ],
                running: false,
                settled: true,
                count: 2,
                fileCount: 0,
                thinkEffort: null,
                durationMs: 8_000,
                startMs: undefined,
            }),
        ).toBe(false);
        expect(
            isToolSubgroup({
                kind: 'think',
                parts: [{ index: 0, part: { type: 'reasoning', state: 'done', text: 'Need a write.' } }],
                running: false,
                settled: true,
                count: 1,
                fileCount: 0,
                thinkEffort: 'brief',
                durationMs: 800,
                startMs: undefined,
            }),
        ).toBe(false);
        expect(
            isToolSubgroup({
                kind: 'edit',
                parts: [
                    { index: 0, part: tool('write_file', 'output-available', { toolCallId: 'w1' }) },
                    { index: 1, part: tool('write_file', 'output-available', { toolCallId: 'w2' }) },
                ],
                running: false,
                settled: true,
                count: 2,
                fileCount: 2,
                thinkEffort: null,
                durationMs: 4_000,
                startMs: undefined,
            }),
        ).toBe(false);
    });
});

describe('resolveThinkEffort', () => {
    it('prefers duration when present', () => {
        expect(resolveThinkEffort(1_000, 8_000)).toBe('brief');
        expect(resolveThinkEffort(8_000, 10)).toBe('normal');
        expect(resolveThinkEffort(20_000, 10)).toBe('high');
    });
});

describe('featuredToolPart', () => {
    it('prefers an incomplete call over a later completed one', () => {
        const featured = featuredToolPart([
            { index: 0, part: tool('grep', 'input-available', { toolCallId: 'g1' }) },
            { index: 1, part: tool('read_file', 'output-available', { toolCallId: 'r1' }) },
        ]);
        expect(featured?.part.type === 'dynamic-tool' ? featured.part.toolCallId : undefined).toBe('g1');
    });

    it('prefers the later incomplete call', () => {
        const featured = featuredToolPart([
            { index: 0, part: tool('grep', 'input-available', { toolCallId: 'g1' }) },
            { index: 1, part: tool('read_file', 'input-available', { toolCallId: 'r1' }) },
        ]);
        expect(featured?.part.type === 'dynamic-tool' ? featured.part.toolCallId : undefined).toBe('r1');
    });

    it('falls back to the later completed call when none are running', () => {
        const featured = featuredToolPart([
            { index: 0, part: tool('grep', 'output-available', { toolCallId: 'g1' }) },
            { index: 1, part: tool('read_file', 'output-available', { toolCallId: 'r1' }) },
        ]);
        expect(featured?.part.type === 'dynamic-tool' ? featured.part.toolCallId : undefined).toBe('r1');
    });

    it('features streaming reasoning over settled tools', () => {
        const featured = featuredToolPart([
            { index: 0, part: tool('grep', 'output-available', { toolCallId: 'g1' }) },
            { index: 1, part: { type: 'reasoning', state: 'streaming', text: 'Need another lookup.' } },
        ]);
        expect(featured?.part).toMatchObject({ type: 'reasoning', state: 'streaming' });
    });

    it('features an incomplete tool over streaming reasoning', () => {
        const featured = featuredToolPart([
            { index: 0, part: { type: 'reasoning', state: 'streaming', text: 'Need a lookup.' } },
            { index: 1, part: tool('grep', 'input-available', { toolCallId: 'g1' }) },
        ]);
        expect(featured?.part.type === 'dynamic-tool' ? featured.part.toolCallId : undefined).toBe('g1');
    });

    it('does not feature settled reasoning', () => {
        const featured = featuredToolPart([
            { index: 0, part: tool('grep', 'output-available', { toolCallId: 'g1' }) },
            { index: 1, part: { type: 'reasoning', state: 'done', text: 'Looked it up.' } },
        ]);
        expect(featured?.part.type === 'dynamic-tool' ? featured.part.toolCallId : undefined).toBe('g1');
    });
});

describe('isOnlyLiveRun', () => {
    it('is true while the open run is all the turn has shown', () => {
        expect(isOnlyLiveRun(assistant([tool('grep', 'output-available')]))).toBe(true);
        expect(
            isOnlyLiveRun(
                assistant([
                    tool('grep', 'output-available'),
                    tool('web_search', 'output-available', { toolCallId: 'w1' }),
                ]),
            ),
        ).toBe(true);
    });

    it('is false once anything outside the open run is on screen', () => {
        expect(isOnlyLiveRun(assistant([]))).toBe(false);
        expect(
            isOnlyLiveRun(
                assistant([{ type: 'text', state: 'done', text: 'Checking.' }, tool('grep', 'output-available')]),
            ),
        ).toBe(false);
        expect(isOnlyLiveRun(assistant([tool('grep', 'output-available')], 'complete'))).toBe(false);
    });
});

describe('isToolIncomplete', () => {
    it('treats input-streaming and input-available as incomplete', () => {
        expect(isToolIncomplete(tool('grep', 'input-streaming', { toolCallId: 'g1' }))).toBe(true);
        expect(isToolIncomplete(tool('grep', 'input-available', { toolCallId: 'g1' }))).toBe(true);
        expect(isToolIncomplete(tool('grep', 'output-available', { toolCallId: 'g1' }))).toBe(false);
    });
});

describe('buildTurnTimeline', () => {
    it('keeps a lone thought row instead of wrapping Worked', () => {
        const nodes = buildTurnTimeline(
            assistant(
                [
                    { type: 'reasoning', state: 'done', text: 'Need to look this up.' },
                    { type: 'text', state: 'done', text: 'Done.' },
                ],
                'complete',
            ),
        );
        expect(nodes.map((node) => node.type)).toEqual(['group', 'standalone']);
        expect(nodes[0]).toMatchObject({ type: 'group', group: { kind: 'think' } });
    });

    it('collapses consecutive explore tools, then wraps Worked once the reply starts', () => {
        const nodes = buildTurnTimeline(
            assistant(
                [
                    { type: 'reasoning', state: 'done', text: 'Search first.' },
                    tool('grep', 'output-available', { toolCallId: 'g1' }),
                    tool('read_file', 'output-available', { toolCallId: 'r1', input: { path: 'a.ts' } }),
                    tool('read_file', 'output-available', { toolCallId: 'r2', input: { path: 'b.ts' } }),
                    tool('write_file', 'output-available', { toolCallId: 'w1', input: { path: 'a.ts' } }),
                    tool('write_file', 'output-available', { toolCallId: 'w2', input: { path: 'c.ts' } }),
                    { type: 'text', state: 'done', text: 'Patched both files.' },
                ],
                'complete',
            ),
        );
        expect(nodes).toHaveLength(2);
        expect(nodes[0]?.type).toBe('worked');
        if (nodes[0]?.type !== 'worked') return;
        expect(describeWorked(nodes[0])).toEqual([
            { type: 'group', kind: 'think', count: 1 },
            { type: 'part', toolName: 'grep' },
            { type: 'group', kind: 'explore', count: 2 },
            { type: 'part', toolName: 'write_file' },
            { type: 'part', toolName: 'write_file' },
        ]);
        expect(nodes[1]).toMatchObject({ type: 'standalone', part: { type: 'text' } });
    });

    it('does not wrap consecutive file edits as a subgroup under Worked', () => {
        const nodes = buildTurnTimeline(
            assistant(
                [
                    { type: 'reasoning', state: 'done', text: 'Patch all four.' },
                    tool('write_file', 'output-available', { toolCallId: 'w1', input: { path: 'a.ts' } }),
                    tool('write_file', 'output-available', { toolCallId: 'w2', input: { path: 'b.ts' } }),
                    tool('write_file', 'output-available', { toolCallId: 'w3', input: { path: 'c.ts' } }),
                    tool('write_file', 'output-available', { toolCallId: 'w4', input: { path: 'd.ts' } }),
                    { type: 'text', state: 'done', text: 'Patched four files.' },
                ],
                'complete',
            ),
        );
        expect(nodes[0]?.type).toBe('worked');
        if (nodes[0]?.type !== 'worked') return;
        expect(describeWorked(nodes[0])).toEqual([
            { type: 'group', kind: 'think', count: 1 },
            { type: 'part', toolName: 'write_file' },
            { type: 'part', toolName: 'write_file' },
            { type: 'part', toolName: 'write_file' },
            { type: 'part', toolName: 'write_file' },
        ]);
    });

    it('does not wrap consecutive file edits as a top-level group', () => {
        const nodes = buildTurnTimeline(
            assistant(
                [
                    tool('write_file', 'output-available', { toolCallId: 'w1', input: { path: 'a.ts' } }),
                    tool('write_file', 'output-available', { toolCallId: 'w2', input: { path: 'b.ts' } }),
                    tool('write_file', 'output-available', { toolCallId: 'w3', input: { path: 'c.ts' } }),
                    tool('write_file', 'output-available', { toolCallId: 'w4', input: { path: 'd.ts' } }),
                ],
                'complete',
            ),
        );
        expect(nodes.map((node) => node.type)).toEqual(['standalone', 'standalone', 'standalone', 'standalone']);
        expect(nodes.map((node) => (node.type === 'standalone' ? node.part : null))).toEqual([
            expect.objectContaining({ type: 'dynamic-tool', toolName: 'write_file', toolCallId: 'w1' }),
            expect.objectContaining({ type: 'dynamic-tool', toolName: 'write_file', toolCallId: 'w2' }),
            expect.objectContaining({ type: 'dynamic-tool', toolName: 'write_file', toolCallId: 'w3' }),
            expect.objectContaining({ type: 'dynamic-tool', toolName: 'write_file', toolCallId: 'w4' }),
        ]);
    });

    it('does not wrap consecutive bash as a subgroup under Worked', () => {
        const nodes = buildTurnTimeline(
            assistant(
                [
                    { type: 'reasoning', state: 'done', text: 'Run all four.' },
                    tool('bash', 'output-available', { toolCallId: 'b1' }),
                    tool('bash', 'output-available', { toolCallId: 'b2' }),
                    tool('bash', 'output-available', { toolCallId: 'b3' }),
                    tool('bash', 'output-available', { toolCallId: 'b4' }),
                    { type: 'text', state: 'done', text: 'Ran four commands.' },
                ],
                'complete',
            ),
        );
        expect(nodes[0]?.type).toBe('worked');
        if (nodes[0]?.type !== 'worked') return;
        expect(describeWorked(nodes[0])).toEqual([
            { type: 'group', kind: 'think', count: 1 },
            { type: 'part', toolName: 'bash' },
            { type: 'part', toolName: 'bash' },
            { type: 'part', toolName: 'bash' },
            { type: 'part', toolName: 'bash' },
        ]);
    });

    it('does not wrap consecutive bash as a top-level group', () => {
        const nodes = buildTurnTimeline(
            assistant(
                [
                    tool('bash', 'output-available', { toolCallId: 'b1' }),
                    tool('bash', 'output-available', { toolCallId: 'b2' }),
                    tool('bash', 'output-available', { toolCallId: 'b3' }),
                    tool('bash', 'output-available', { toolCallId: 'b4' }),
                ],
                'complete',
            ),
        );
        expect(nodes.map((node) => node.type)).toEqual(['standalone', 'standalone', 'standalone', 'standalone']);
        expect(nodes.map((node) => (node.type === 'standalone' ? node.part : null))).toEqual([
            expect.objectContaining({ type: 'dynamic-tool', toolName: 'bash', toolCallId: 'b1' }),
            expect.objectContaining({ type: 'dynamic-tool', toolName: 'bash', toolCallId: 'b2' }),
            expect.objectContaining({ type: 'dynamic-tool', toolName: 'bash', toolCallId: 'b3' }),
            expect.objectContaining({ type: 'dynamic-tool', toolName: 'bash', toolCallId: 'b4' }),
        ]);
    });

    it('does not wrap a single tool as a secondary group under Worked', () => {
        const nodes = buildTurnTimeline(
            assistant(
                [
                    { type: 'reasoning', state: 'done', text: 'Look up both.' },
                    tool('grep', 'output-available', { toolCallId: 'g1' }),
                    tool('write_file', 'output-available', { toolCallId: 'w1', input: { path: 'a.ts' } }),
                    { type: 'text', state: 'done', text: 'Done.' },
                ],
                'complete',
            ),
        );
        expect(nodes[0]?.type).toBe('worked');
        if (nodes[0]?.type !== 'worked') return;
        expect(describeWorked(nodes[0])).toEqual([
            { type: 'group', kind: 'think', count: 1 },
            { type: 'part', toolName: 'grep' },
            { type: 'part', toolName: 'write_file' },
        ]);
    });

    it('does not merge consecutive different tools under Worked', () => {
        const nodes = buildTurnTimeline(
            assistant(
                [
                    { type: 'reasoning', state: 'done', text: 'Search then read.' },
                    tool('grep', 'output-available', { toolCallId: 'g1' }),
                    tool('read_file', 'output-available', { toolCallId: 'r1', input: { path: 'a.ts' } }),
                    tool('write_file', 'output-available', { toolCallId: 'w1', input: { path: 'a.ts' } }),
                    { type: 'text', state: 'done', text: 'Patched.' },
                ],
                'complete',
            ),
        );
        expect(nodes[0]?.type).toBe('worked');
        if (nodes[0]?.type !== 'worked') return;
        expect(describeWorked(nodes[0])).toEqual([
            { type: 'group', kind: 'think', count: 1 },
            { type: 'part', toolName: 'grep' },
            { type: 'part', toolName: 'read_file' },
            { type: 'part', toolName: 'write_file' },
        ]);
    });

    it('wraps two or more consecutive same-tool calls under Worked', () => {
        const nodes = buildTurnTimeline(
            assistant(
                [
                    { type: 'reasoning', state: 'done', text: 'Read both, then patch.' },
                    tool('read_file', 'output-available', { toolCallId: 'r1', input: { path: 'a.ts' } }),
                    tool('read_file', 'output-available', { toolCallId: 'r2', input: { path: 'b.ts' } }),
                    tool('write_file', 'output-available', { toolCallId: 'w1', input: { path: 'a.ts' } }),
                    { type: 'text', state: 'done', text: 'Patched.' },
                ],
                'complete',
            ),
        );
        expect(nodes[0]?.type).toBe('worked');
        if (nodes[0]?.type !== 'worked') return;
        expect(describeWorked(nodes[0])).toEqual([
            { type: 'group', kind: 'think', count: 1 },
            { type: 'group', kind: 'explore', count: 2 },
            { type: 'part', toolName: 'write_file' },
        ]);
        const subgroup = nodes[0].items[1];
        expect(subgroup?.type).toBe('group');
        if (subgroup?.type !== 'group') return;
        expect(isToolSubgroup(subgroup.group)).toBe(true);
    });

    it('skips whitespace-only text so adjacent explore tools stay in one group', () => {
        const nodes = buildTurnTimeline(
            assistant(
                [
                    tool('grep', 'output-available', { toolCallId: 'g1' }),
                    { type: 'text', state: 'done', text: '\n' },
                    tool('read_file', 'output-available', { toolCallId: 'r1', input: { path: 'a.ts' } }),
                ],
                'complete',
            ),
        );
        expect(nodes).toHaveLength(1);
        expect(nodes[0]).toMatchObject({ type: 'group', group: { kind: 'explore', count: 2 } });
    });

    it('does not wrap a single edit as a group', () => {
        const nodes = buildTurnTimeline(
            assistant(
                [tool('write_file', 'output-available', { toolCallId: 'w1', input: { path: 'a.ts' } })],
                'complete',
            ),
        );
        expect(nodes).toHaveLength(1);
        expect(nodes[0]).toMatchObject({
            type: 'standalone',
            part: { type: 'dynamic-tool', toolName: 'write_file' },
        });
    });

    it('wraps a think row plus one tool as Worked', () => {
        const nodes = buildTurnTimeline(
            assistant(
                [
                    { type: 'reasoning', state: 'done', text: 'One lookup.' },
                    tool('grep', 'output-available', { toolCallId: 'g1' }),
                    { type: 'text', state: 'done', text: 'Found it.' },
                ],
                'complete',
            ),
        );
        expect(nodes.map((node) => node.type)).toEqual(['worked', 'standalone']);
        if (nodes[0]?.type !== 'worked') return;
        expect(describeWorked(nodes[0])).toEqual([
            { type: 'group', kind: 'think', count: 1 },
            { type: 'part', toolName: 'grep' },
        ]);
    });

    it('does not wrap a single activity kind as Worked, even with several tools', () => {
        const nodes = buildTurnTimeline(
            assistant(
                [
                    tool('etherscan_request', 'output-available', { toolCallId: 'e1' }),
                    tool('erc20_allowance', 'output-available', { toolCallId: 'e2' }),
                    { type: 'text', state: 'done', text: 'Allowance looks fine.' },
                ],
                'complete',
            ),
        );
        expect(nodes.map((node) => node.type)).toEqual(['group', 'standalone']);
        expect(nodes[0]).toMatchObject({ type: 'group', group: { kind: 'chain', count: 2 } });
    });

    it('keeps mixed in-flight tools as an activity group, not a response-level window', () => {
        const nodes = buildTurnTimeline(
            assistant([
                tool('grep', 'input-available', { toolCallId: 'g1' }),
                tool('read_file', 'input-available', { toolCallId: 'r1', input: { path: 'a.ts' } }),
            ]),
        );
        expect(nodes.map((node) => node.type)).toEqual(['group']);
        expect(nodes[0]).toMatchObject({ type: 'group', group: { kind: 'explore', count: 2, running: true } });
        if (nodes[0]?.type !== 'group') return;
        expect(isToolSubgroup(nodes[0].group)).toBe(false);
    });

    it('marks an open run live and drops the mark once it closes', () => {
        const open = buildTurnTimeline(
            assistant([
                { type: 'reasoning', state: 'done', text: 'Look it up.' },
                tool('grep', 'output-available', { toolCallId: 'g1' }),
                tool('bash', 'input-available', { toolCallId: 'b1' }),
            ]),
        );
        expect(open.length).toBeGreaterThan(0);
        expect(open.every((node) => node.type !== 'worked' && node.live)).toBe(true);

        const closed = buildTurnTimeline(
            assistant(
                [
                    { type: 'reasoning', state: 'done', text: 'Look it up.' },
                    tool('grep', 'output-available', { toolCallId: 'g1' }),
                    tool('bash', 'output-available', { toolCallId: 'b1' }),
                    { type: 'text', state: 'done', text: 'Done.' },
                ],
                'complete',
            ),
        );
        expect(closed.map((node) => node.type)).toEqual(['worked', 'standalone']);
        expect(closed.some((node) => node.type !== 'worked' && node.live)).toBe(false);
    });

    it('treats consecutive same-tool calls as a subgroup', () => {
        const nodes = buildTurnTimeline(
            assistant([
                tool('read_file', 'input-available', { toolCallId: 'r1', input: { path: 'a.ts' } }),
                tool('read_file', 'input-available', { toolCallId: 'r2', input: { path: 'b.ts' } }),
            ]),
        );
        expect(nodes.map((node) => node.type)).toEqual(['group']);
        expect(nodes[0]).toMatchObject({ type: 'group', group: { kind: 'explore', count: 2, running: true } });
        if (nodes[0]?.type !== 'group') return;
        expect(isToolSubgroup(nodes[0].group)).toBe(true);
    });

    it('expands live file edits as standalone cards', () => {
        const nodes = buildTurnTimeline(
            assistant([
                tool('write_file', 'input-available', { toolCallId: 'w1', input: { path: 'a.ts' } }),
                tool('write_file', 'input-available', { toolCallId: 'w2', input: { path: 'b.ts' } }),
                tool('write_file', 'input-available', { toolCallId: 'w3', input: { path: 'c.ts' } }),
                tool('write_file', 'input-available', { toolCallId: 'w4', input: { path: 'd.ts' } }),
            ]),
        );
        expect(nodes.map((node) => node.type)).toEqual(['standalone', 'standalone', 'standalone', 'standalone']);
        expect(
            nodes.map((node) =>
                node.type === 'standalone' && node.part.type === 'dynamic-tool' ? node.part.toolCallId : null,
            ),
        ).toEqual(['w1', 'w2', 'w3', 'w4']);
    });

    it('expands live bash as standalone cards', () => {
        const nodes = buildTurnTimeline(
            assistant([
                tool('bash', 'input-available', { toolCallId: 'b1' }),
                tool('bash', 'input-available', { toolCallId: 'b2' }),
                tool('bash', 'input-available', { toolCallId: 'b3' }),
                tool('bash', 'input-available', { toolCallId: 'b4' }),
            ]),
        );
        expect(nodes.map((node) => node.type)).toEqual(['standalone', 'standalone', 'standalone', 'standalone']);
        expect(
            nodes.map((node) =>
                node.type === 'standalone' && node.part.type === 'dynamic-tool' ? node.part.toolCallId : null,
            ),
        ).toEqual(['b1', 'b2', 'b3', 'b4']);
    });

    it('does not fold mixed live tools into one window', () => {
        const nodes = buildTurnTimeline(
            assistant([
                tool('grep', 'output-available', { toolCallId: 'g1' }),
                tool('write_file', 'output-available', { toolCallId: 'w1', input: { path: 'a.ts' } }),
                tool('read_file', 'input-available', { toolCallId: 'r1', input: { path: 'b.ts' } }),
                tool('bash', 'input-available', { toolCallId: 'b1' }),
            ]),
        );
        expect(nodes.map((node) => node.type)).toEqual(['standalone', 'standalone', 'standalone', 'standalone']);
        expect(
            nodes.map((node) =>
                node.type === 'standalone' && node.part.type === 'dynamic-tool' ? node.part.toolCallId : null,
            ),
        ).toEqual(['g1', 'w1', 'r1', 'b1']);
    });

    it('does not fold a settled mixed run into Worked while the turn is still streaming', () => {
        const nodes = buildTurnTimeline(
            assistant([
                tool('grep', 'output-available', { toolCallId: 'g1' }),
                tool('write_file', 'output-available', { toolCallId: 'w1', input: { path: 'a.ts' } }),
            ]),
        );
        expect(nodes.map((node) => node.type)).toEqual(['standalone', 'standalone']);
    });

    it('closes the open run as Worked when the agent starts a text reply', () => {
        const nodes = buildTurnTimeline(
            assistant([
                tool('grep', 'output-available', { toolCallId: 'g1' }),
                tool('write_file', 'output-available', { toolCallId: 'w1', input: { path: 'a.ts' } }),
                { type: 'text', state: 'streaming', text: 'Patched the file.' },
            ]),
        );
        expect(nodes.map((node) => node.type)).toEqual(['worked', 'standalone']);
        if (nodes[0]?.type !== 'worked') return;
        expect(describeWorked(nodes[0])).toEqual([
            { type: 'part', toolName: 'grep' },
            { type: 'part', toolName: 'write_file' },
        ]);
        expect(nodes[1]).toMatchObject({ type: 'standalone', part: { type: 'text' } });
    });

    it('closes the open run as Worked when an authorization card starts', () => {
        const nodes = buildTurnTimeline(
            assistant([
                tool('grep', 'output-available', { toolCallId: 'g1' }),
                tool('write_file', 'output-available', { toolCallId: 'w1', input: { path: 'a.ts' } }),
                {
                    type: 'authorization',
                    displayName: 'Connect GitHub',
                    description: 'Authorize to continue.',
                    state: 'required',
                    authorization: { url: 'https://example.com/auth' },
                },
            ]),
        );
        expect(nodes.map((node) => node.type)).toEqual(['worked', 'standalone']);
        expect(nodes[1]).toMatchObject({ type: 'standalone', part: { type: 'authorization' } });
    });

    it('closes the open run as Worked once the turn completes', () => {
        const nodes = buildTurnTimeline(
            assistant(
                [
                    tool('grep', 'output-available', { toolCallId: 'g1' }),
                    tool('write_file', 'output-available', { toolCallId: 'w1', input: { path: 'a.ts' } }),
                ],
                'complete',
            ),
        );
        expect(nodes.map((node) => node.type)).toEqual(['worked']);
        if (nodes[0]?.type !== 'worked') return;
        expect(describeWorked(nodes[0])).toEqual([
            { type: 'part', toolName: 'grep' },
            { type: 'part', toolName: 'write_file' },
        ]);
    });

    it('keeps mixed in-flight kinds as separate rows', () => {
        const nodes = buildTurnTimeline(
            assistant([
                tool('grep', 'input-available', { toolCallId: 'g1' }),
                tool('write_file', 'input-available', { toolCallId: 'w1', input: { path: 'a.ts' } }),
            ]),
        );
        expect(nodes.map((node) => node.type)).toEqual(['standalone', 'standalone']);
        expect(
            nodes.map((node) =>
                node.type === 'standalone' && node.part.type === 'dynamic-tool' ? node.part.toolCallId : null,
            ),
        ).toEqual(['g1', 'w1']);
    });

    it('keeps a single in-flight tool as the tool row', () => {
        const nodes = buildTurnTimeline(assistant([tool('grep', 'input-available', { toolCallId: 'g1' })]));
        expect(nodes).toHaveLength(1);
        expect(nodes[0]).toMatchObject({
            type: 'standalone',
            part: { type: 'dynamic-tool', toolName: 'grep', state: 'input-available' },
        });
    });

    it('keeps reasoning as its own think row beside tools', () => {
        const nodes = buildTurnTimeline(
            assistant([
                tool('grep', 'input-available', { toolCallId: 'g1' }),
                tool('read_file', 'input-available', { toolCallId: 'r1', input: { path: 'a.ts' } }),
                { type: 'reasoning', state: 'done', text: 'Need a write next.' },
                tool('write_file', 'input-available', { toolCallId: 'w1', input: { path: 'a.ts' } }),
            ]),
        );
        expect(nodes.map((node) => node.type)).toEqual(['group', 'group', 'standalone']);
        expect(nodes[0]).toMatchObject({ type: 'group', group: { kind: 'explore', count: 2 } });
        expect(nodes[1]).toMatchObject({ type: 'group', group: { kind: 'think' } });
        expect(nodes[2]).toMatchObject({
            type: 'standalone',
            part: { type: 'dynamic-tool', toolCallId: 'w1' },
        });
    });

    it('does not fold a think row and one tool into a window', () => {
        const nodes = buildTurnTimeline(
            assistant([
                { type: 'reasoning', state: 'streaming', text: 'Need a lookup.' },
                tool('grep', 'input-available', { toolCallId: 'g1' }),
            ]),
        );
        expect(nodes.map((node) => node.type)).toEqual(['group', 'standalone']);
        expect(nodes[0]).toMatchObject({ type: 'group', group: { kind: 'think' } });
        expect(nodes[1]).toMatchObject({
            type: 'standalone',
            part: { type: 'dynamic-tool', toolCallId: 'g1' },
        });
    });

    it('keeps streaming reasoning as a think row after a settled tool', () => {
        const nodes = buildTurnTimeline(
            assistant([
                tool('grep', 'output-available', { toolCallId: 'g1' }),
                { type: 'reasoning', state: 'streaming', text: 'Need a write next.' },
            ]),
        );
        expect(nodes.map((node) => node.type)).toEqual(['standalone', 'group']);
        expect(nodes[1]).toMatchObject({ type: 'group', group: { kind: 'think', running: true } });
    });

    it('settles leftover streaming reasoning once the turn completes', () => {
        const nodes = buildTurnTimeline(
            assistant(
                [
                    tool('grep', 'output-available', { toolCallId: 'g1' }),
                    { type: 'reasoning', state: 'streaming', text: 'Need a write next.' },
                ],
                'complete',
            ),
        );
        expect(nodes.map((node) => node.type)).toEqual(['worked']);
        if (nodes[0]?.type !== 'worked') return;
        expect(nodes[0].running).toBe(false);
        expect(describeWorked(nodes[0])).toEqual([
            { type: 'part', toolName: 'grep' },
            { type: 'group', kind: 'think', count: 1 },
        ]);
        const think = nodes[0].items[1];
        expect(think).toMatchObject({ type: 'group', group: { kind: 'think', running: false } });
    });

    it('skips empty streaming reasoning so the wait is not a timeline row', () => {
        const nodes = buildTurnTimeline(
            assistant([
                tool('grep', 'output-available', { toolCallId: 'g1' }),
                { type: 'reasoning', state: 'streaming', text: '' },
            ]),
        );
        expect(nodes.map((node) => node.type)).toEqual(['standalone']);
    });

    it('does not append a Think row after settled tools while the next step has not started', () => {
        const nodes = buildTurnTimeline(assistant([tool('grep', 'output-available', { toolCallId: 'g1' })]));
        expect(nodes.map((node) => node.type)).toEqual(['standalone']);
    });

    it('does not append a Think row once a finished reply follows the last tool', () => {
        const nodes = buildTurnTimeline(
            assistant([
                tool('grep', 'output-available', { toolCallId: 'g1' }),
                { type: 'text', state: 'done', text: 'Here is the answer.' },
            ]),
        );
        expect(nodes.map((node) => node.type)).toEqual(['standalone', 'standalone']);
    });

    it('does not append a Think row after a completed turn', () => {
        const nodes = buildTurnTimeline(
            assistant([tool('grep', 'output-available', { toolCallId: 'g1' })], 'complete'),
        );
        expect(nodes.map((node) => node.type)).toEqual(['standalone']);
    });

    it('keeps a settled same-kind run as a group until the turn completes', () => {
        const nodes = buildTurnTimeline(
            assistant([
                tool('grep', 'output-available', { toolCallId: 'g1' }),
                tool('read_file', 'output-available', { toolCallId: 'r1', input: { path: 'a.ts' } }),
            ]),
        );
        expect(nodes.map((node) => node.type)).toEqual(['group']);
        expect(nodes[0]).toMatchObject({ type: 'group', group: { kind: 'explore', count: 2 } });
        if (nodes[0]?.type !== 'group') return;
        expect(isToolSubgroup(nodes[0].group)).toBe(false);
    });

    it('keeps HITL cards outside the Worked collapse', () => {
        const nodes = buildTurnTimeline(
            assistant(
                [
                    tool('grep', 'output-available', { toolCallId: 'g1' }),
                    {
                        type: 'dynamic-tool',
                        toolCallId: 'q1',
                        toolName: 'ask_question',
                        state: 'approval-requested',
                        input: { prompt: 'Which chain?' },
                        approval: { id: 'a' },
                    },
                    { type: 'text', state: 'done', text: 'Waiting.' },
                ],
                'complete',
            ),
        );
        expect(nodes.map((node) => node.type)).toEqual(['standalone', 'standalone', 'standalone']);
        expect(nodes[1]).toMatchObject({
            type: 'standalone',
            part: { type: 'dynamic-tool', toolName: 'ask_question' },
        });
    });

    it('wraps settled tools as Worked when a HITL card splits the turn', () => {
        const nodes = buildTurnTimeline(
            assistant([
                tool('grep', 'output-available', { toolCallId: 'g1' }),
                tool('write_file', 'output-available', { toolCallId: 'w1', input: { path: 'a.ts' } }),
                {
                    type: 'dynamic-tool',
                    toolCallId: 'approve-1',
                    toolName: 'signTx',
                    state: 'approval-requested',
                    input: {},
                    approval: { id: 'a' },
                    toolMetadata: {
                        eve: {
                            inputRequest: {
                                kind: 'tool-approval',
                                prompt: 'Approve tool call: signTx',
                                requestId: 'a',
                            },
                        },
                    },
                },
            ]),
        );
        expect(nodes.map((node) => node.type)).toEqual(['worked', 'standalone']);
        expect(nodes[1]).toMatchObject({
            type: 'standalone',
            part: { type: 'dynamic-tool', toolName: 'signTx' },
        });
    });

    it('starts a new activity run after a HITL reply', () => {
        const nodes = buildTurnTimeline(
            assistant([
                tool('grep', 'output-available', { toolCallId: 'g1' }),
                tool('write_file', 'output-available', { toolCallId: 'w1', input: { path: 'a.ts' } }),
                {
                    type: 'dynamic-tool',
                    toolCallId: 'approve-1',
                    toolName: 'signTx',
                    state: 'approval-responded',
                    input: {},
                    approval: { id: 'a' },
                    toolMetadata: {
                        eve: {
                            inputRequest: {
                                kind: 'tool-approval',
                                prompt: 'Approve tool call: signTx',
                                requestId: 'a',
                            },
                            inputResponse: { optionId: 'approve' },
                        },
                    },
                },
                tool('read_file', 'output-available', { toolCallId: 'r1', input: { path: 'b.ts' } }),
                tool('bash', 'output-available', { toolCallId: 'b1' }),
            ]),
        );
        expect(nodes.map((node) => node.type)).toEqual(['worked', 'standalone', 'standalone', 'standalone']);
        expect(nodes[2]).toMatchObject({
            type: 'standalone',
            part: { type: 'dynamic-tool', toolCallId: 'r1' },
        });
        expect(nodes[3]).toMatchObject({
            type: 'standalone',
            part: { type: 'dynamic-tool', toolCallId: 'b1' },
        });
    });

    it('closes the window after HITL once the later run settles and the turn completes', () => {
        const nodes = buildTurnTimeline(
            assistant(
                [
                    tool('grep', 'output-available', { toolCallId: 'g1' }),
                    tool('write_file', 'output-available', { toolCallId: 'w1', input: { path: 'a.ts' } }),
                    {
                        type: 'dynamic-tool',
                        toolCallId: 'approve-1',
                        toolName: 'signTx',
                        state: 'approval-responded',
                        input: {},
                        approval: { id: 'a' },
                        toolMetadata: {
                            eve: {
                                inputRequest: {
                                    kind: 'tool-approval',
                                    prompt: 'Approve tool call: signTx',
                                    requestId: 'a',
                                },
                                inputResponse: { optionId: 'approve' },
                            },
                        },
                    },
                    tool('read_file', 'output-available', { toolCallId: 'r1', input: { path: 'b.ts' } }),
                    tool('bash', 'output-available', { toolCallId: 'b1' }),
                ],
                'complete',
            ),
        );
        expect(nodes.map((node) => node.type)).toEqual(['worked', 'standalone', 'worked']);
        if (nodes[2]?.type !== 'worked') return;
        expect(describeWorked(nodes[2])).toEqual([
            { type: 'part', toolName: 'read_file' },
            { type: 'part', toolName: 'bash' },
        ]);
    });

    it('keeps later mixed tools as rows after HITL while they are still running', () => {
        const nodes = buildTurnTimeline(
            assistant([
                tool('grep', 'output-available', { toolCallId: 'g1' }),
                tool('write_file', 'output-available', { toolCallId: 'w1', input: { path: 'a.ts' } }),
                {
                    type: 'dynamic-tool',
                    toolCallId: 'approve-1',
                    toolName: 'signTx',
                    state: 'approval-responded',
                    input: {},
                    approval: { id: 'a' },
                    toolMetadata: {
                        eve: {
                            inputRequest: {
                                kind: 'tool-approval',
                                prompt: 'Approve tool call: signTx',
                                requestId: 'a',
                            },
                            inputResponse: { optionId: 'approve' },
                        },
                    },
                },
                tool('read_file', 'input-available', { toolCallId: 'r1', input: { path: 'b.ts' } }),
                tool('bash', 'input-available', { toolCallId: 'b1' }),
            ]),
        );
        expect(nodes.map((node) => node.type)).toEqual(['worked', 'standalone', 'standalone', 'standalone']);
        expect(nodes[3]).toMatchObject({
            type: 'standalone',
            part: { type: 'dynamic-tool', toolCallId: 'b1' },
        });
    });

    it('reads duration from stream event timestamps', () => {
        const events: ChatStreamEvent[] = [
            {
                type: 'actions.requested',
                data: {
                    actions: [{ kind: 'tool-call', callId: 'g1', toolName: 'grep', input: {} }],
                    sequence: 1,
                    stepIndex: 0,
                    turnId: 'turn-1',
                },
                meta: { at: '2026-01-01T00:00:00.000Z', id: 'e1' },
            },
            {
                type: 'action.result',
                data: {
                    result: { kind: 'tool-result', callId: 'g1', toolName: 'grep', output: {} },
                    sequence: 2,
                    status: 'completed',
                    stepIndex: 0,
                    turnId: 'turn-1',
                },
                meta: { at: '2026-01-01T00:00:08.000Z', id: 'e2' },
            },
            {
                type: 'actions.requested',
                data: {
                    actions: [{ kind: 'tool-call', callId: 'r1', toolName: 'read_file', input: {} }],
                    sequence: 3,
                    stepIndex: 0,
                    turnId: 'turn-1',
                },
                meta: { at: '2026-01-01T00:00:08.000Z', id: 'e3' },
            },
            {
                type: 'action.result',
                data: {
                    result: { kind: 'tool-result', callId: 'r1', toolName: 'read_file', output: {} },
                    sequence: 4,
                    status: 'completed',
                    stepIndex: 0,
                    turnId: 'turn-1',
                },
                meta: { at: '2026-01-01T00:00:12.000Z', id: 'e4' },
            },
        ];
        const nodes = buildTurnTimeline(
            assistant(
                [
                    tool('grep', 'output-available', { toolCallId: 'g1' }),
                    tool('read_file', 'output-available', { toolCallId: 'r1', input: { path: 'a.ts' } }),
                    { type: 'text', state: 'done', text: 'ok' },
                ],
                'complete',
            ),
            { events },
        );
        expect(nodes[0]).toMatchObject({ type: 'group', group: { kind: 'explore', durationMs: 12_000 } });
    });
});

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
    isToolIncomplete,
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
        expect(classifyToolActivity('firefly_wallet_list')).toBe('wallet');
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
        expect(featured?.part.toolCallId).toBe('g1');
    });

    it('prefers the later incomplete call', () => {
        const featured = featuredToolPart([
            { index: 0, part: tool('grep', 'input-available', { toolCallId: 'g1' }) },
            { index: 1, part: tool('read_file', 'input-available', { toolCallId: 'r1' }) },
        ]);
        expect(featured?.part.toolCallId).toBe('r1');
    });

    it('falls back to the later completed call when none are running', () => {
        const featured = featuredToolPart([
            { index: 0, part: tool('grep', 'output-available', { toolCallId: 'g1' }) },
            { index: 1, part: tool('read_file', 'output-available', { toolCallId: 'r1' }) },
        ]);
        expect(featured?.part.toolCallId).toBe('r1');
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
            { type: 'group', kind: 'edit', count: 2 },
        ]);
        expect(nodes[0].items[3]).toMatchObject({ type: 'group', group: { kind: 'edit', fileCount: 2 } });
        expect(nodes[1]).toMatchObject({ type: 'standalone', part: { type: 'text' } });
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

    it('does not wrap a single tool call as Worked', () => {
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
        expect(nodes.map((node) => node.type)).toEqual(['group', 'group', 'standalone']);
        expect(nodes[1]).toMatchObject({ type: 'group', group: { kind: 'explore', count: 1 } });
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

    it('collapses consecutive in-flight tools into a featured window', () => {
        const nodes = buildTurnTimeline(
            assistant([
                tool('grep', 'input-available', { toolCallId: 'g1' }),
                tool('read_file', 'input-available', { toolCallId: 'r1', input: { path: 'a.ts' } }),
            ]),
        );
        expect(nodes).toHaveLength(1);
        expect(nodes[0]).toMatchObject({
            type: 'tool-window',
            featured: { part: { toolCallId: 'r1' } },
        });
        if (nodes[0]?.type !== 'tool-window') return;
        expect(nodes[0].parts).toHaveLength(2);
    });

    it('folds settled tools into Worked and keeps the live window to in-flight calls', () => {
        const nodes = buildTurnTimeline(
            assistant([
                tool('grep', 'output-available', { toolCallId: 'g1' }),
                tool('write_file', 'output-available', { toolCallId: 'w1', input: { path: 'a.ts' } }),
                tool('read_file', 'input-available', { toolCallId: 'r1', input: { path: 'b.ts' } }),
                tool('bash', 'input-available', { toolCallId: 'b1' }),
            ]),
        );
        expect(nodes.map((node) => node.type)).toEqual(['worked', 'tool-window']);
        expect(nodes[1]).toMatchObject({
            type: 'tool-window',
            featured: { part: { toolCallId: 'b1' } },
        });
        if (nodes[0]?.type !== 'worked' || nodes[1]?.type !== 'tool-window') return;
        expect(describeWorked(nodes[0])).toEqual([
            { type: 'part', toolName: 'grep' },
            { type: 'part', toolName: 'write_file' },
        ]);
        expect(nodes[1].parts.map((item) => item.part.toolCallId)).toEqual(['r1', 'b1']);
    });

    it('features the later incomplete tool across kinds', () => {
        const nodes = buildTurnTimeline(
            assistant([
                tool('grep', 'input-available', { toolCallId: 'g1' }),
                tool('write_file', 'input-available', { toolCallId: 'w1', input: { path: 'a.ts' } }),
            ]),
        );
        expect(nodes[0]).toMatchObject({
            type: 'tool-window',
            featured: { part: { toolCallId: 'w1' } },
        });
    });

    it('keeps a single in-flight tool as a group', () => {
        const nodes = buildTurnTimeline(assistant([tool('grep', 'input-available', { toolCallId: 'g1' })]));
        expect(nodes).toHaveLength(1);
        expect(nodes[0]).toMatchObject({ type: 'group', group: { kind: 'explore', running: true, count: 1 } });
    });

    it('splits the live window around a think row', () => {
        const nodes = buildTurnTimeline(
            assistant([
                tool('grep', 'input-available', { toolCallId: 'g1' }),
                tool('read_file', 'input-available', { toolCallId: 'r1', input: { path: 'a.ts' } }),
                { type: 'reasoning', state: 'done', text: 'Need a write next.' },
                tool('write_file', 'input-available', { toolCallId: 'w1', input: { path: 'a.ts' } }),
            ]),
        );
        expect(nodes.map((node) => node.type)).toEqual(['tool-window', 'group', 'group']);
        expect(nodes[0]).toMatchObject({
            type: 'tool-window',
            featured: { part: { toolCallId: 'r1' } },
        });
        expect(nodes[1]).toMatchObject({ type: 'group', group: { kind: 'think' } });
        expect(nodes[2]).toMatchObject({ type: 'group', group: { kind: 'edit', running: true, count: 1 } });
    });

    it('returns settled groups once every tool in the run has finished', () => {
        const nodes = buildTurnTimeline(
            assistant([
                tool('grep', 'output-available', { toolCallId: 'g1' }),
                tool('read_file', 'output-available', { toolCallId: 'r1', input: { path: 'a.ts' } }),
            ]),
        );
        expect(nodes).toHaveLength(1);
        expect(nodes[0]).toMatchObject({ type: 'group', group: { kind: 'explore', running: false, count: 2 } });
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
        expect(nodes.map((node) => node.type)).toEqual(['group', 'standalone', 'standalone']);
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

    it('keeps later settled tools in Worked after a HITL reply', () => {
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
        expect(nodes.map((node) => node.type)).toEqual(['worked', 'standalone', 'worked']);
        if (nodes[2]?.type !== 'worked') return;
        expect(describeWorked(nodes[2])).toEqual([
            { type: 'part', toolName: 'read_file' },
            { type: 'part', toolName: 'bash' },
        ]);
    });

    it('keeps the tool window after HITL when later calls are still running', () => {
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
        expect(nodes.map((node) => node.type)).toEqual(['worked', 'standalone', 'tool-window']);
        expect(nodes[2]).toMatchObject({
            type: 'tool-window',
            featured: { part: { toolCallId: 'b1' } },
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
        ];
        const nodes = buildTurnTimeline(
            assistant(
                [tool('grep', 'output-available', { toolCallId: 'g1' }), { type: 'text', state: 'done', text: 'ok' }],
                'complete',
            ),
            { events },
        );
        expect(nodes[0]).toMatchObject({ type: 'group', group: { kind: 'explore', durationMs: 8_000 } });
    });
});

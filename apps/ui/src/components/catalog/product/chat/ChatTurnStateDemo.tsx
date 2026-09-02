'use client';

import type { ChatMessage, ChatMessagePart, ChatStreamEvent } from '@dimensiondev/ui/chatToolTypes';
import { memo } from 'react';

import { catalogPart } from '#/components/catalog/product/chat/chatCatalogFixtures.js';
import {
    type ChatSnapshot,
    ChatStateSnapshotDemo,
    SNAPSHOT_USER_MESSAGE,
} from '#/components/catalog/product/chat/ChatStateSnapshot.js';

const SEARCH_RUNNING = catalogPart('turn-search', 'web_search', 'running');
const SEARCH_SETTLED = catalogPart('turn-search', 'web_search', 'success');
const SEARCH_B_SETTLED = catalogPart('turn-search-b', 'web_search', 'success');
const SEARCH_B_RUNNING = catalogPart('turn-search-b', 'web_search', 'running');
const QUOTE_SETTLED = catalogPart('turn-quote', 'crypto_quotes_latest', 'success');

const REASONING_LIVE: ChatMessagePart = {
    type: 'reasoning',
    state: 'streaming',
    text: 'Looking up the latest ETH quote and related markets.',
    stepIndex: 0,
};

const REASONING_DONE: ChatMessagePart = {
    type: 'reasoning',
    state: 'done',
    text: 'Looking up the latest ETH quote and related markets.',
    stepIndex: 0,
};

const REPLY_STREAMING: ChatMessagePart = {
    type: 'text',
    state: 'streaming',
    text: 'ETH is currently',
};

const REPLY_SETTLED: ChatMessagePart = {
    type: 'text',
    state: 'done',
    text: 'ETH is around $3,412, with sentiment in Greed. Funding and the nearest prediction markets are both leaning slightly long.',
};

const T0 = '2026-08-25T06:00:00.000Z';
const T1 = '2026-08-25T06:00:03.200Z';
const T2 = '2026-08-25T06:00:04.100Z';
const T3 = '2026-08-25T06:00:08.400Z';
const T4 = '2026-08-25T06:00:11.200Z';
const T5 = '2026-08-25T06:00:14.800Z';

const SETTLED_EVENTS: readonly ChatStreamEvent[] = [
    { type: 'reasoning.appended', meta: { at: T0 }, data: { turnId: 'demo', stepIndex: 0 } },
    { type: 'reasoning.completed', meta: { at: T1 }, data: { turnId: 'demo', stepIndex: 0 } },
    { type: 'actions.requested', meta: { at: T2 }, data: { actions: [{ callId: 'turn-search' }] } },
    { type: 'action.result', meta: { at: T3 }, data: { result: { callId: 'turn-search' } } },
    { type: 'actions.requested', meta: { at: T3 }, data: { actions: [{ callId: 'turn-search-b' }] } },
    { type: 'action.result', meta: { at: T4 }, data: { result: { callId: 'turn-search-b' } } },
    { type: 'actions.requested', meta: { at: T4 }, data: { actions: [{ callId: 'turn-quote' }] } },
    { type: 'action.result', meta: { at: T5 }, data: { result: { callId: 'turn-quote' } } },
];

function assistant(parts: ChatMessage['parts'], status: 'complete' | 'streaming'): ChatMessage {
    return {
        id: 'assistant-1',
        role: 'assistant',
        metadata: { status, turnId: 'demo' },
        parts,
    };
}

const SWITCHES: readonly ChatSnapshot[] = [
    {
        id: 'submitted',
        label: 'submitted',
        caption: 'Request left, no stream events yet. Empty assistant rows are skipped — only the thinking dot.',
        status: 'submitted',
        messages: [SNAPSHOT_USER_MESSAGE],
    },
    {
        id: 'pending-send',
        label: 'pending · send',
        caption:
            'Follow-up while the turn is still in flight. The new user bubble pulses below the live reply; thinking stays with the generating turn (hidden here because content is already on screen).',
        status: 'streaming',
        messages: [
            SNAPSHOT_USER_MESSAGE,
            assistant([REASONING_LIVE, SEARCH_RUNNING], 'streaming'),
            {
                id: 'user-pending',
                role: 'user',
                metadata: { optimistic: true, queued: true, status: 'submitted' },
                parts: [{ type: 'text', text: 'Also compare that to BTC.' }],
            },
        ],
    },
    {
        id: 'pending-wait',
        label: 'pending · wait',
        caption:
            'Follow-ups queued while the current turn is still waiting for tokens. The thinking dot stays under the generating question; later user bubbles wait below it.',
        status: 'streaming',
        messages: [
            SNAPSHOT_USER_MESSAGE,
            assistant(
                [
                    { type: 'step-start' },
                    { type: 'reasoning', state: 'streaming', text: '', stepIndex: 0 },
                    { type: 'text', state: 'streaming', text: '' },
                ],
                'streaming',
            ),
            {
                id: 'user-pending-wait',
                role: 'user',
                metadata: { optimistic: true, queued: true, status: 'submitted' },
                parts: [{ type: 'text', text: 'Also compare that to BTC.' }],
            },
        ],
    },
    {
        id: 'streaming-empty',
        label: 'streaming · empty',
        caption: 'Stream is open, but only step-start / empty parts. Still just the thinking dot.',
        status: 'streaming',
        messages: [
            SNAPSHOT_USER_MESSAGE,
            assistant(
                [
                    { type: 'step-start' },
                    { type: 'reasoning', state: 'streaming', text: '', stepIndex: 0 },
                    { type: 'text', state: 'streaming', text: '' },
                ],
                'streaming',
            ),
        ],
    },
    {
        id: 'streaming-content',
        label: 'streaming · content',
        caption:
            'Visible thinking and two consecutive web_search calls. Expanding that subgroup lists every call. Copy / follow-ups stay hidden. Composer is Stop.',
        status: 'streaming',
        messages: [SNAPSHOT_USER_MESSAGE, assistant([REASONING_LIVE, SEARCH_SETTLED, SEARCH_B_RUNNING], 'streaming')],
    },
    {
        id: 'ready',
        label: 'ready',
        caption:
            'Turn settled. Worked is collapsed; the reply, actions, and follow-ups sit below it. Composer is Send.',
        status: 'ready',
        events: SETTLED_EVENTS,
        showFollowups: true,
        messages: [
            SNAPSHOT_USER_MESSAGE,
            assistant([REASONING_DONE, SEARCH_SETTLED, SEARCH_B_SETTLED, QUOTE_SETTLED, REPLY_SETTLED], 'complete'),
        ],
    },
    {
        id: 'error',
        label: 'error',
        caption:
            'Hook failed before any visible assistant content. Error notice under the question. Composer unlocked.',
        status: 'error',
        error: new Error('HTTP 502: upstream model timeout'),
        messages: [SNAPSHOT_USER_MESSAGE],
    },
    {
        id: 'interrupted',
        label: 'interrupted',
        caption:
            'Store is idle but the last assistant row is still marked streaming. Interrupted notice; composer stays Stop until that row is released; actions stay hidden.',
        status: 'ready',
        messages: [SNAPSHOT_USER_MESSAGE, assistant([REASONING_DONE, SEARCH_RUNNING, REPLY_STREAMING], 'streaming')],
    },
];

export const ChatTurnStateDemo = memo(function ChatTurnStateDemo() {
    return <ChatStateSnapshotDemo switches={SWITCHES} defaultId="submitted" groupLabel="Turn state" />;
});

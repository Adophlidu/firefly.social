'use client';

import type { ChatMessage, ChatMessagePart, ChatStreamEvent } from '@dimensiondev/ui/chatToolTypes';
import { memo } from 'react';

import {
    type ChatSnapshot,
    ChatStateSnapshotDemo,
    SNAPSHOT_USER_IMAGE_MESSAGE,
    SNAPSHOT_USER_MESSAGE,
} from '#/components/catalog/product/chat/ChatStateSnapshot.js';

const REASONING_TEXT = 'Looking up the latest ETH quote and related markets.';

const REPLY_MARKDOWN = `ETH is currently **$3,412**.

\`\`\`json
{ "symbol": "ETH", "price": 3412.2 }
\`\`\`
`;

const T0 = '2026-08-25T06:00:00.000Z';
const T1 = '2026-08-25T06:00:08.000Z';

const REASONING_DONE_EVENTS: readonly ChatStreamEvent[] = [
    { type: 'reasoning.appended', meta: { at: T0 }, data: { turnId: 'demo', stepIndex: 0 } },
    { type: 'reasoning.completed', meta: { at: T1 }, data: { turnId: 'demo', stepIndex: 0 } },
];

function assistant(parts: ChatMessage['parts'], status: 'complete' | 'streaming'): ChatMessage {
    return {
        id: 'assistant-1',
        role: 'assistant',
        metadata: { status, turnId: 'demo' },
        parts,
    };
}

const AUTH_REQUIRED: ChatMessagePart = {
    type: 'authorization',
    displayName: 'OKX',
    description: 'Connect OKX to look up this account.',
    state: 'required',
    authorization: { url: 'https://example.com/oauth', userCode: 'WD4K-9Q2P' },
};

const AUTH_COMPLETED: ChatMessagePart = {
    type: 'authorization',
    displayName: 'OKX',
    description: 'Connect OKX to look up this account.',
    state: 'completed',
    outcome: 'authorized',
};

const PARAGRAPH_CITES =
    '[AirNow](https://airnow.gov/aqi "cite: Air quality index") [EPA](https://www.epa.gov/sunsafety/uv-index-scale-0 "cite: UV index scale")';

const SEARCH_CITATION_PART: ChatMessagePart = {
    type: 'dynamic-tool',
    toolCallId: 'cite-search',
    toolName: 'web_search',
    state: 'output-available',
    input: { query: 'Shanghai air quality UV' },
    output: {
        results: [
            { url: 'https://airnow.gov/aqi', title: 'Air quality index' },
            { url: 'https://www.epa.gov/sunsafety/uv-index-scale-0', title: 'UV index scale' },
        ],
    },
};

const SWITCHES: readonly ChatSnapshot[] = [
    {
        id: 'user-image',
        label: 'user · image',
        caption: 'User turn with an attached image above the text bubble.',
        status: 'ready',
        messages: [
            SNAPSHOT_USER_IMAGE_MESSAGE,
            assistant(
                [{ type: 'text', state: 'done', text: 'The chart is trending up over the last 24 hours.' }],
                'complete',
            ),
        ],
    },
    {
        id: 'reasoning-empty',
        label: 'reasoning · empty',
        caption: 'Streaming reasoning with no text yet. The assistant row is skipped — only the thinking dot.',
        status: 'streaming',
        messages: [
            SNAPSHOT_USER_MESSAGE,
            assistant([{ type: 'reasoning', state: 'streaming', text: '', stepIndex: 0 }], 'streaming'),
        ],
    },
    {
        id: 'reasoning-streaming',
        label: 'reasoning · streaming',
        caption: 'Thinking… row, expanded, follows the tail while the source grows.',
        status: 'streaming',
        messages: [
            SNAPSHOT_USER_MESSAGE,
            assistant([{ type: 'reasoning', state: 'streaming', text: REASONING_TEXT, stepIndex: 0 }], 'streaming'),
        ],
    },
    {
        id: 'reasoning-done',
        label: 'reasoning · done',
        caption: 'Collapsed Thought row with duration. Default closed after the block settles.',
        status: 'ready',
        events: REASONING_DONE_EVENTS,
        messages: [
            SNAPSHOT_USER_MESSAGE,
            assistant([{ type: 'reasoning', state: 'done', text: REASONING_TEXT, stepIndex: 0 }], 'complete'),
        ],
    },
    {
        id: 'text-empty',
        label: 'text · empty',
        caption: 'Empty text part is skipped. Same thinking dot as empty reasoning.',
        status: 'streaming',
        messages: [SNAPSHOT_USER_MESSAGE, assistant([{ type: 'text', state: 'streaming', text: '' }], 'streaming')],
    },
    {
        id: 'text-streaming',
        label: 'text · streaming',
        caption: 'Markdown while tokens arrive. Fenced code skips highlight until the part is done.',
        status: 'streaming',
        messages: [
            SNAPSHOT_USER_MESSAGE,
            assistant([{ type: 'text', state: 'streaming', text: REPLY_MARKDOWN }], 'streaming'),
        ],
    },
    {
        id: 'text-done',
        label: 'text · done',
        caption: 'Settled Markdown with highlighting. Copy / share / reload appear under the reply.',
        status: 'ready',
        messages: [
            SNAPSHOT_USER_MESSAGE,
            assistant([{ type: 'text', state: 'done', text: REPLY_MARKDOWN }], 'complete'),
        ],
    },
    {
        id: 'text-citations',
        label: 'text · citations',
        caption:
            'A web_search call plus paragraph-end cite links: one source capsule closes the paragraph; the body link stays a plain link.',
        status: 'ready',
        messages: [
            {
                id: 'user-1',
                role: 'user',
                parts: [{ type: 'text', text: '上海今天空气质量和紫外线怎么样？' }],
            },
            assistant(
                [
                    SEARCH_CITATION_PART,
                    {
                        type: 'text',
                        state: 'done',
                        text: `上海空气质量页面显示为“优”；紫外线预报显示今日最高约为 **5**，属于中等强度，详见 [EPA 说明](https://www.epa.gov/sunsafety/uv-index-scale-0)。${PARAGRAPH_CITES}`,
                    },
                ],
                'complete',
            ),
        ],
    },
    {
        id: 'auth-required',
        label: 'auth · required',
        caption: 'Warning dot, name, description, device code, and Continue. HITL parks the turn — composer is Send.',
        status: 'ready',
        messages: [SNAPSHOT_USER_MESSAGE, assistant([AUTH_REQUIRED], 'complete')],
    },
    {
        id: 'auth-completed',
        label: 'auth · completed',
        caption: 'Title plus outcome sentence (OKX connected.). Continue is gone.',
        status: 'ready',
        messages: [SNAPSHOT_USER_MESSAGE, assistant([AUTH_COMPLETED], 'complete')],
    },
];

export const ChatContentStateDemo = memo(function ChatContentStateDemo() {
    return (
        <ChatStateSnapshotDemo
            switches={SWITCHES}
            defaultId="text-citations"
            groupLabel="Thinking, text, and authorization"
        />
    );
});

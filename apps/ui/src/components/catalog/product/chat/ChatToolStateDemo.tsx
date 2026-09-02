'use client';

import type { ChatMessage, ChatToolPart } from '@dimensiondev/ui/chatToolTypes';
import { memo } from 'react';

import { catalogPart } from '#/components/catalog/product/chat/chatCatalogFixtures.js';
import {
    type ChatSnapshot,
    ChatStateSnapshotDemo,
    SNAPSHOT_USER_MESSAGE,
} from '#/components/catalog/product/chat/ChatStateSnapshot.js';

const SEARCH = catalogPart('tool-search', 'web_search', 'success');
const SEARCH_INPUT = SEARCH.input;
const ASK_PENDING = catalogPart('tool-ask', 'ask_question', 'question');
const ASK_ANSWERED = catalogPart('tool-ask', 'ask_question', 'success', { answer: { optionId: 'okx' } });

function assistant(part: ChatToolPart, status: 'complete' | 'streaming'): ChatMessage {
    return {
        id: 'assistant-1',
        role: 'assistant',
        metadata: { status, turnId: 'demo' },
        parts: [part],
    };
}

function searchCall(state: ChatToolPart['state'], extra: Partial<ChatToolPart> = {}): ChatToolPart {
    return {
        type: 'dynamic-tool',
        toolCallId: 'tool-search',
        toolName: 'web_search',
        state,
        input: SEARCH_INPUT,
        ...extra,
    };
}

const SWITCHES: readonly ChatSnapshot[] = [
    {
        id: 'input-streaming',
        label: 'input-streaming',
        caption: 'Arguments still arriving. One pulsing row: tool name plus the in-flight phrase.',
        status: 'streaming',
        messages: [SNAPSHOT_USER_MESSAGE, assistant(searchCall('input-streaming'), 'streaming')],
    },
    {
        id: 'input-available',
        label: 'input-available',
        caption: 'Arguments complete, still executing. Same pulsing row as input-streaming.',
        status: 'streaming',
        messages: [SNAPSHOT_USER_MESSAGE, assistant(searchCall('input-available'), 'streaming')],
    },
    {
        id: 'approval-requested',
        label: 'approval-requested',
        caption: 'Question prompt + option list. HITL parks the turn — composer is Send.',
        status: 'ready',
        messages: [SNAPSHOT_USER_MESSAGE, assistant(ASK_PENDING, 'complete')],
    },
    {
        id: 'approval-responded',
        label: 'approval-responded',
        caption: 'User already answered. Collapses to Ask Question · the chosen option.',
        status: 'streaming',
        messages: [SNAPSHOT_USER_MESSAGE, assistant(ASK_ANSWERED, 'streaming')],
    },
    {
        id: 'output-available',
        label: 'output-available',
        caption: 'Settled success: tool name plus the result phrase.',
        status: 'ready',
        messages: [SNAPSHOT_USER_MESSAGE, assistant(SEARCH, 'complete')],
    },
    {
        id: 'output-error',
        label: 'output-error',
        caption:
            'Failed in red: tool name plus Failed · short reason. Click the row to inspect the call and full error.',
        status: 'ready',
        messages: [
            SNAPSHOT_USER_MESSAGE,
            assistant(
                searchCall('output-error', { errorText: 'Timed out\nThe origin did not respond within 30s.' }),
                'complete',
            ),
        ],
    },
    {
        id: 'output-denied',
        label: 'output-denied',
        caption: 'Approval was refused. The row reads Denied, not in the error color. Click to inspect.',
        status: 'ready',
        messages: [
            SNAPSHOT_USER_MESSAGE,
            assistant(
                searchCall('output-denied', { approval: { id: 'req-tool-search', reason: 'Denied' } }),
                'complete',
            ),
        ],
    },
];

export const ChatToolStateDemo = memo(function ChatToolStateDemo() {
    return <ChatStateSnapshotDemo switches={SWITCHES} defaultId="input-available" groupLabel="Tool state" />;
});

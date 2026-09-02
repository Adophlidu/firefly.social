import type { ChatToolPart } from '@dimensiondev/ui/chatToolTypes';

import {
    type ChatToolCallScenario,
    createChatToolCallDeck,
    type DemoCallAnswer,
    type DemoCallState,
    demoCallToPart,
} from '#/components/catalog/product/chat/chatToolCallScenarios.js';

const DECK = createChatToolCallDeck();

export function catalogScenario(
    toolName: string,
    match?: (scenario: ChatToolCallScenario) => boolean,
): ChatToolCallScenario {
    const found = DECK.find((scenario) => scenario.toolName === toolName && (match ? match(scenario) : true));
    if (!found) {
        throw new Error(`Missing chat catalog fixture for ${toolName}`);
    }
    return found;
}

export function catalogPart(
    id: string,
    toolName: string,
    state: DemoCallState,
    options?: {
        match?: (scenario: ChatToolCallScenario) => boolean;
        answer?: DemoCallAnswer;
    },
): ChatToolPart {
    return demoCallToPart({
        id,
        scenario: catalogScenario(toolName, options?.match),
        state,
        answer: options?.answer,
    });
}

export function isGitStatusBash(scenario: ChatToolCallScenario): boolean {
    return scenario.toolName === 'bash' && commandOf(scenario).includes('git status');
}

export function isPnpmTestBash(scenario: ChatToolCallScenario): boolean {
    return scenario.toolName === 'bash' && commandOf(scenario).includes('pnpm test');
}

export function isLsMissingBash(scenario: ChatToolCallScenario): boolean {
    return scenario.toolName === 'bash' && commandOf(scenario).includes('ls /missing');
}

export function isFileUpdate(scenario: ChatToolCallScenario): boolean {
    return scenario.toolName === 'write_file' && typeof scenario.previousFileContent === 'string';
}

export function isOneLineWrite(scenario: ChatToolCallScenario): boolean {
    if (scenario.toolName !== 'write_file') return false;
    const { input } = scenario;
    if (input === null || typeof input !== 'object' || Array.isArray(input)) return false;
    const content = 'content' in input ? input.content : undefined;
    return typeof content === 'string' && !content.trimEnd().includes('\n');
}

export function isMultilineNewWrite(scenario: ChatToolCallScenario): boolean {
    return scenario.toolName === 'write_file' && !isFileUpdate(scenario) && !isOneLineWrite(scenario);
}

const COMPLETED_TODOS = [
    { content: 'Look up ETH quote', status: 'completed' },
    { content: 'Check wallet allowance', status: 'completed' },
    { content: 'Draft the swap plan', status: 'completed' },
    { content: 'Ask which venue to use', status: 'completed' },
] as const;

export function catalogCompletedTodoPart(id: string): ChatToolPart {
    return demoCallToPart({
        id,
        scenario: {
            toolName: 'todo',
            durationMs: [300, 1_100],
            outcome: 'success',
            input: { todos: COMPLETED_TODOS },
            output: {
                counts: { cancelled: 0, completed: 4, in_progress: 0, pending: 0, total: 4 },
                todos: COMPLETED_TODOS,
            },
        },
        state: 'success',
    });
}

function commandOf(scenario: ChatToolCallScenario): string {
    const { input } = scenario;
    if (input === null || typeof input !== 'object' || Array.isArray(input)) return '';
    const command = 'command' in input ? input.command : undefined;
    return typeof command === 'string' ? command : '';
}

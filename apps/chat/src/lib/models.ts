/**
 * Backend model choices, switched per turn via the `x-firefly-model` header.
 * `label`/`description` are the fuzzed-down copy shown in the UI; `id` is the
 * exact value the backend expects on the header.
 */
export type ChatModelId = 'Terra' | 'Luna' | 'DeepSeek V4 Flash';

export interface ChatModelOption {
    readonly id: ChatModelId;
    readonly label: string;
    readonly description: string;
}

export const DEFAULT_CHAT_MODEL_ID: ChatModelId = 'Terra';

export const CHAT_MODEL_OPTIONS: readonly ChatModelOption[] = [
    { id: 'Terra', label: 'Terra', description: 'Smartest, best for complex questions' },
    { id: 'Luna', label: 'Luna', description: 'Balanced speed and quality' },
    { id: 'DeepSeek V4 Flash', label: 'Flash', description: 'Fastest responses' },
];

export function isChatModelId(value: string): value is ChatModelId {
    return CHAT_MODEL_OPTIONS.some((option) => option.id === value);
}

export function getChatModelOption(modelId: ChatModelId): ChatModelOption {
    return CHAT_MODEL_OPTIONS.find((option) => option.id === modelId) ?? CHAT_MODEL_OPTIONS[0];
}

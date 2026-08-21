/**
 * Backend model choices, switched per turn via the `x-firefly-model` header.
 * `label`/`description` are the fuzzed-down copy shown in the UI; `id` is the
 * exact allowlist key the backend expects on the header.
 */
export const CHAT_MODEL_IDS = {
    terra: 'openrouter-openai/gpt-5.6-terra',
    luna: 'openrouter-openai/gpt-5.6-luna',
    deepseekFlash: 'openrouter-deepseek/deepseek-v4-flash-0731',
} as const;

export type ChatModelId = (typeof CHAT_MODEL_IDS)[keyof typeof CHAT_MODEL_IDS];

export interface ChatModelOption {
    readonly id: ChatModelId;
    readonly label: string;
    readonly description: string;
}

export const DEFAULT_CHAT_MODEL_ID: ChatModelId = CHAT_MODEL_IDS.terra;

/** Display names that used to be stored / sent before the header was aligned. */
const LEGACY_CHAT_MODEL_IDS: Readonly<Record<string, ChatModelId>> = {
    Terra: CHAT_MODEL_IDS.terra,
    Luna: CHAT_MODEL_IDS.luna,
    'DeepSeek V4 Flash': CHAT_MODEL_IDS.deepseekFlash,
};

export const CHAT_MODEL_OPTIONS: readonly ChatModelOption[] = [
    { id: CHAT_MODEL_IDS.terra, label: 'Smart', description: 'Most capable' },
    { id: CHAT_MODEL_IDS.luna, label: 'Balanced', description: 'Speed and quality' },
    { id: CHAT_MODEL_IDS.deepseekFlash, label: 'Flash', description: 'Fastest responses' },
];

export function isChatModelId(value: string): value is ChatModelId {
    return CHAT_MODEL_OPTIONS.some((option) => option.id === value);
}

/** Accepts current allowlist keys and the old UI labels that used to be stored. */
export function parseChatModelId(value: string): ChatModelId | null {
    if (isChatModelId(value)) return value;
    return LEGACY_CHAT_MODEL_IDS[value] ?? null;
}

export function getChatModelOption(modelId: ChatModelId): ChatModelOption {
    return CHAT_MODEL_OPTIONS.find((option) => option.id === modelId) ?? CHAT_MODEL_OPTIONS[0];
}

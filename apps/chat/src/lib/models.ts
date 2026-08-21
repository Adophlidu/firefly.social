import { t } from '@lingui/core/macro';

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

const CHAT_MODEL_ID_LIST: readonly ChatModelId[] = [
    CHAT_MODEL_IDS.terra,
    CHAT_MODEL_IDS.luna,
    CHAT_MODEL_IDS.deepseekFlash,
];

/** Display names that used to be stored / sent before the header was aligned. */
const LEGACY_CHAT_MODEL_IDS: Readonly<Record<string, ChatModelId>> = {
    Terra: CHAT_MODEL_IDS.terra,
    Luna: CHAT_MODEL_IDS.luna,
    'DeepSeek V4 Flash': CHAT_MODEL_IDS.deepseekFlash,
};

/**
 * A function, not a module-level constant: `t` resolves against the active
 * locale at call time, and this module is imported (and evaluated) before
 * LinguiClientProvider activates i18n on the client. Call from a component's
 * render body — which always runs after that activation — never at module scope.
 */
export function getChatModelOptions(): readonly ChatModelOption[] {
    return [
        { id: CHAT_MODEL_IDS.terra, label: t`Smart`, description: t`Most capable` },
        { id: CHAT_MODEL_IDS.luna, label: t`Balanced`, description: t`Speed and quality` },
        { id: CHAT_MODEL_IDS.deepseekFlash, label: t`Flash`, description: t`Fastest responses` },
    ];
}

export function isChatModelId(value: string): value is ChatModelId {
    return CHAT_MODEL_ID_LIST.includes(value as ChatModelId);
}

/** Accepts current allowlist keys and the old UI labels that used to be stored. */
export function parseChatModelId(value: string): ChatModelId | null {
    if (isChatModelId(value)) return value;
    return LEGACY_CHAT_MODEL_IDS[value] ?? null;
}

export function getChatModelOption(modelId: ChatModelId): ChatModelOption {
    const options = getChatModelOptions();
    return options.find((option) => option.id === modelId) ?? options[0];
}

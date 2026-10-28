import type { ChatDefaultModel } from '@dimensiondev/utils/chatPreferences';
import { t } from '@lingui/core/macro';

/**
 * Backend model choices, switched per turn via the `x-firefly-model` header.
 * `label`/`description` are the fuzzed-down copy shown in the UI; `id` is the
 * exact allowlist key the backend expects on the header.
 */
export const CHAT_MODEL_IDS = {
    sol: 'openrouter-openai/gpt-6-sol',
    luna: 'openrouter-openai/gpt-6-luna',
    deepseekFlash: 'openrouter-deepseek/deepseek-v4-flash-0731',
} as const;

export type ChatModelId = (typeof CHAT_MODEL_IDS)[keyof typeof CHAT_MODEL_IDS];

export interface ChatModelOption {
    readonly id: ChatModelId;
    readonly label: string;
    readonly description: string;
}

export const DEFAULT_CHAT_MODEL_ID: ChatModelId = CHAT_MODEL_IDS.sol;

/** The model behind each tier the host settings store as the default for new chats. */
const CHAT_MODEL_ID_BY_TIER: Readonly<Record<ChatDefaultModel, ChatModelId>> = {
    smart: CHAT_MODEL_IDS.sol,
    balanced: CHAT_MODEL_IDS.luna,
    flash: CHAT_MODEL_IDS.deepseekFlash,
};

export function resolveChatModelIdForTier(tier: ChatDefaultModel): ChatModelId {
    return CHAT_MODEL_ID_BY_TIER[tier];
}

const CHAT_MODEL_ID_LIST: readonly ChatModelId[] = [
    CHAT_MODEL_IDS.sol,
    CHAT_MODEL_IDS.luna,
    CHAT_MODEL_IDS.deepseekFlash,
];

/**
 * Values that used to be stored / sent: the UI labels from before the header was
 * aligned, and the GPT-5.6 keys the backend accepted before it moved to GPT-6.
 */
const LEGACY_CHAT_MODEL_IDS: Readonly<Record<string, ChatModelId>> = {
    Terra: CHAT_MODEL_IDS.sol,
    Luna: CHAT_MODEL_IDS.luna,
    'DeepSeek V4 Flash': CHAT_MODEL_IDS.deepseekFlash,
    'openrouter-openai/gpt-5.6-terra': CHAT_MODEL_IDS.sol,
    'openrouter-openai/gpt-5.6-luna': CHAT_MODEL_IDS.luna,
};

/**
 * A function, not a module-level constant: `t` resolves against the active
 * locale at call time, and this module is imported (and evaluated) before
 * LinguiClientProvider activates i18n on the client. Call from a component's
 * render body — which always runs after that activation — never at module scope.
 */
export function getChatModelOptions(): readonly ChatModelOption[] {
    return [
        { id: CHAT_MODEL_IDS.sol, label: t`Smart`, description: t`Most capable` },
        { id: CHAT_MODEL_IDS.luna, label: t`Balanced`, description: t`Speed and quality` },
        { id: CHAT_MODEL_IDS.deepseekFlash, label: t`Flash`, description: t`Fastest responses` },
    ];
}

export function isChatModelId(value: string): value is ChatModelId {
    return CHAT_MODEL_ID_LIST.includes(value as ChatModelId);
}

/** Accepts current allowlist keys and the older values that used to be stored. */
export function parseChatModelId(value: string): ChatModelId | null {
    if (isChatModelId(value)) return value;
    return LEGACY_CHAT_MODEL_IDS[value] ?? null;
}

export function getChatModelOption(modelId: ChatModelId): ChatModelOption {
    const options = getChatModelOptions();
    return options.find((option) => option.id === modelId) ?? options[0];
}

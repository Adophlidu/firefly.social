import type { ChatDefaultModel } from '@dimensiondev/utils/chatPreferences';
import { t } from '@lingui/core/macro';

/**
 * Backend model choices, switched per turn via the `x-firefly-model` header.
 * Both the UI and the request use stable tiers; routing belongs to the server.
 */
export const CHAT_MODEL_IDS = {
    smart: 'smart',
    balanced: 'balanced',
    flash: 'flash',
    uncensored: 'uncensored',
} as const;

export type ChatModelId = (typeof CHAT_MODEL_IDS)[keyof typeof CHAT_MODEL_IDS];

export interface ChatModelOption {
    readonly id: ChatModelId;
    readonly label: string;
    readonly description: string;
}

export const DEFAULT_CHAT_MODEL_ID: ChatModelId = CHAT_MODEL_IDS.flash;

/** The model behind each tier the host settings store as the default for new chats. */
const CHAT_MODEL_ID_BY_TIER: Readonly<Record<ChatDefaultModel, ChatModelId>> = {
    smart: CHAT_MODEL_IDS.smart,
    balanced: CHAT_MODEL_IDS.balanced,
    flash: CHAT_MODEL_IDS.flash,
};

export function resolveChatModelIdForTier(tier: ChatDefaultModel): ChatModelId {
    return CHAT_MODEL_ID_BY_TIER[tier];
}

const CHAT_MODEL_ID_LIST: readonly ChatModelId[] = [
    CHAT_MODEL_IDS.smart,
    CHAT_MODEL_IDS.balanced,
    CHAT_MODEL_IDS.flash,
    CHAT_MODEL_IDS.uncensored,
];

/**
 * A function, not a module-level constant: `t` resolves against the active
 * locale at call time, and this module is imported (and evaluated) before
 * LinguiClientProvider activates i18n on the client. Call from a component's
 * render body — which always runs after that activation — never at module scope.
 */
export function getChatModelOptions(): readonly ChatModelOption[] {
    return [
        { id: CHAT_MODEL_IDS.smart, label: t`Smart`, description: t`Most capable` },
        { id: CHAT_MODEL_IDS.balanced, label: t`Balanced`, description: t`Speed and quality` },
        { id: CHAT_MODEL_IDS.flash, label: t`Flash`, description: t`Fastest responses` },
        { id: CHAT_MODEL_IDS.uncensored, label: t`Uncensored`, description: t`Fewer refusals, 5× credits` },
    ];
}

/**
 * The two choices the switch under the composer offers; same call-time rule as above.
 * Auto sends `flash` and leaves routing to the server.
 */
export function getChatModelSwitchOptions(): readonly ChatModelOption[] {
    return [
        {
            id: CHAT_MODEL_IDS.flash,
            label: t`Auto`,
            description: t`Firefly AI picks the model for each question and can search the web.`,
        },
        {
            id: CHAT_MODEL_IDS.uncensored,
            label: t`Uncensored`,
            description: t`Answers with fewer refusals. Uses 5× credits and can't search the web yet.`,
        },
    ];
}

export function isChatModelId(value: string): value is ChatModelId {
    return CHAT_MODEL_ID_LIST.includes(value as ChatModelId);
}

/** Accepts public tiers and the default alias, which means Flash like on the server. */
export function parseChatModelId(value: string): ChatModelId | null {
    if (isChatModelId(value)) return value;
    return value === 'default' ? DEFAULT_CHAT_MODEL_ID : null;
}

export function getChatModelOption(modelId: ChatModelId): ChatModelOption {
    const options = getChatModelOptions();
    return options.find((option) => option.id === modelId) ?? options[0];
}

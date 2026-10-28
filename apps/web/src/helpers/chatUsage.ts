import type { ChatModelUsage } from '#/providers/firefly/agent/ChatUsageApi.js';

export enum ChatModelFamily {
    Smart = 'smart',
    Balanced = 'balanced',
    Flash = 'flash',
}

/**
 * Usage rows name the provider model that served the step (e.g. `openai/gpt-6.1-sol:online`),
 * not the picker's allowlist key, so match on the family instead of the exact id.
 */
export function resolveChatModelFamily(modelId: string | null): ChatModelFamily | null {
    if (!modelId) return null;
    const segments = modelId.toLowerCase().split(/[-/:]/);
    if (segments.includes('deepseek')) return ChatModelFamily.Flash;
    if (segments.includes('luna')) return ChatModelFamily.Balanced;
    if (segments.includes('sol') || segments.includes('terra')) return ChatModelFamily.Smart;
    return null;
}

/** `inputTokens` already counts cache reads, so the total is input plus output. */
export function getChatUsageTotalTokens(usage: Pick<ChatModelUsage, 'inputTokens' | 'outputTokens'>) {
    return usage.inputTokens + usage.outputTokens;
}

export interface ChatUsageSummary {
    totalTokens: number;
    rows: ChatModelUsage[];
}

/** Sums the month and lists models by spend, largest first; empty rows are dropped. */
export function summarizeChatUsage(usage: readonly ChatModelUsage[]): ChatUsageSummary {
    const rows = usage
        .filter((row) => getChatUsageTotalTokens(row) > 0)
        .sort((a, b) => getChatUsageTotalTokens(b) - getChatUsageTotalTokens(a));
    const totalTokens = rows.reduce((sum, row) => sum + getChatUsageTotalTokens(row), 0);
    return { totalTokens, rows };
}

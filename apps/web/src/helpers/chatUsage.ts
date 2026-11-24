import type { ChatModelUsage } from '#/providers/firefly/agent/ChatUsageApi.js';

export enum ChatModelFamily {
    Smart = 'smart',
    Balanced = 'balanced',
    Flash = 'flash',
    Uncensored = 'uncensored',
}

/** The Agent returns stable tiers; unrecognized historical rows use Smart. */
export function resolveChatModelFamily(modelId: string | null): ChatModelFamily {
    if (modelId === ChatModelFamily.Balanced) return ChatModelFamily.Balanced;
    if (modelId === ChatModelFamily.Flash) return ChatModelFamily.Flash;
    if (modelId === ChatModelFamily.Uncensored) return ChatModelFamily.Uncensored;
    return ChatModelFamily.Smart;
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

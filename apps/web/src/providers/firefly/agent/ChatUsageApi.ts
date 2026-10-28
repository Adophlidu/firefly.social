import { eveApiFetch } from '#/providers/firefly/agent/EveApi.js';

/** Token spend of one model over the period; `modelId` is the provider model id, or `null` for old sessions. */
export interface ChatModelUsage {
    readonly modelId: string | null;
    readonly inputTokens: number;
    readonly outputTokens: number;
    readonly cacheReadTokens: number;
    readonly cacheWriteTokens: number;
}

export interface ChatMonthlyUsageResult {
    /** The caller's calendar month as ISO instants; `end` is exclusive. */
    readonly period: { readonly start: string; readonly end: string };
    readonly usage: readonly ChatModelUsage[];
}

/** This month's token spend, by model, in the caller's time zone. */
export function getChatMonthlyUsage(): Promise<ChatMonthlyUsageResult> {
    const offset = new Date().getTimezoneOffset();
    return eveApiFetch(`/api/usage/monthly?timeZoneOffsetMinutes=${offset}`);
}

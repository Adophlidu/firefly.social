export function isIntentSwapDetail(intent: string | null | undefined, isIntent: string | null | undefined) {
    return intent === 'true' || isIntent === 'true';
}

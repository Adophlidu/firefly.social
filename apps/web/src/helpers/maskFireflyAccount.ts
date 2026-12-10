export interface MaskedFireflyAccountInput {
    displayName?: string | null;
    profileId?: string | null;
}

/** Mask a Firefly display name while preserving leading/trailing characters for recognition. */
export function maskDisplayName(displayName?: string | null): string | null {
    const trimmed = displayName?.trim();
    if (!trimmed) return null;

    const chars = Array.from(trimmed);
    if (chars.length <= 1) return `${chars[0]}*`;
    if (chars.length === 2) return `${chars[0]}*`;
    if (chars.length <= 4) return `${chars[0]}**${chars[chars.length - 1]}`;
    return `${chars.slice(0, 2).join('')}***${chars.slice(-2).join('')}`;
}

/** Mask a Firefly UID down to its trailing 4 characters (e.g. `****8763`). */
export function maskFireflyUid(uid?: string | null): string | null {
    const trimmed = uid?.trim();
    if (!trimmed) return null;
    if (trimmed.length <= 4) return trimmed;
    return `****${trimmed.slice(-4)}`;
}

/** Format a masked label such as `Su***ot (UID ****8763)` or `UID ****8763`. */
export function formatMaskedFireflyAccount(account?: MaskedFireflyAccountInput | null): string {
    if (!account) return '';

    const maskedName = maskDisplayName(account.displayName);
    const maskedUid = maskFireflyUid(account.profileId);

    if (maskedName && maskedUid) return `${maskedName} (UID ${maskedUid})`;
    if (maskedUid) return `UID ${maskedUid}`;
    return maskedName ?? '';
}

function requireValue(value: string, error: string): string {
    const trimmed = value.trim();
    if (!trimmed) throw new Error(error);
    return encodeURIComponent(trimmed);
}

/** A Polymarket event page on firefly.social (also the native app's event deeplink). */
export function polymarketEventPath(eventSlug: string): string {
    return `/polymarket/event/${requireValue(eventSlug, 'EVENT_SLUG_REQUIRED')}`;
}

/** A predictor's Polymarket profile on firefly.social (also the native app's profile deeplink). */
export function polymarketProfilePath(address: string): string {
    return `/polymarket/profile/${requireValue(address, 'PROFILE_ADDRESS_REQUIRED')}`;
}

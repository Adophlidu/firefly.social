export function getPublicParameters(eventId: string, previousEventId: string | null) {
    return {
        public_uuid: eventId,
        public_previous_uuid: previousEventId,
        public_ua: typeof navigator !== 'undefined' ? navigator.userAgent : undefined,
        public_href: typeof location !== 'undefined' ? location.href : undefined,
    };
}

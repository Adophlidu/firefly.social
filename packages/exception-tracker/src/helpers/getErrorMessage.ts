/**
 * Describes an Event (e.g. a script's `error` event used as a rejection reason),
 * which would otherwise stringify to `{"isTrusted":true}`: its type, the element
 * that fired it and that element's URL, or the class of a non-element target.
 */
function describeEvent(event: Event): string {
    const type = `type=${event.type || 'unknown'}`;
    // Reading an exotic target (e.g. a cross-origin WindowProxy) can throw.
    try {
        const parts = [type];
        const target: unknown = event.target;
        if (target !== null && typeof target === 'object') {
            const element = target as { tagName?: unknown; src?: unknown; href?: unknown };
            if (typeof element.tagName === 'string') {
                parts.push(`target=${element.tagName.toLowerCase()}`);
                const url = [element.src, element.href].find((value) => typeof value === 'string' && value !== '');
                if (typeof url === 'string') parts.push(`url=${url.slice(0, 300)}`);
            } else {
                parts.push(`target=${target.constructor?.name || 'unknown'}`);
            }
        }
        return `Event (${parts.join(', ')})`;
    } catch {
        return `Event (${type})`;
    }
}

/**
 * Extracts a readable message from an unknown value.
 * Plain objects stringify to "[object Object]" - this produces meaningful output.
 */
export function getErrorMessage(value: unknown): string {
    if (typeof Event !== 'undefined' && value instanceof Event) {
        return describeEvent(value);
    }
    if (value instanceof Error) {
        return value.message;
    }
    if (typeof value === 'string') {
        return value;
    }
    if (value !== null && typeof value === 'object') {
        const obj = value as Record<string, unknown>;
        const msg = obj.message ?? obj.error ?? obj.err ?? obj.msg ?? obj.reason;
        if (typeof msg === 'string') {
            return msg;
        }
        if (msg instanceof Error) {
            return msg.message;
        }

        try {
            const str = JSON.stringify(value);
            return str.length > 500 ? str.slice(0, 500) + '...' : str;
        } catch {
            return 'Unknown error (object could not be serialized)';
        }
    }
    return String(value);
}

/**
 * Passes live events on while the page is visible. While it is hidden, the latest event per key is
 * held and delivered when the page is shown again. The first event always goes through, so a page
 * opened in a background tab still loads.
 */
export function createVisibleDelivery<T>(deliver: (event: T) => void, getKey: (event: T) => unknown = () => null) {
    const held = new Map<unknown, T>();
    let delivered = false;

    const flush = () => {
        if (document.hidden) return;
        const events = [...held.values()];
        held.clear();
        for (const event of events) deliver(event);
    };
    document.addEventListener('visibilitychange', flush);

    return {
        push(event: T) {
            if (document.hidden && delivered) {
                held.set(getKey(event), event);
                return;
            }
            delivered = true;
            deliver(event);
        },
        dispose() {
            document.removeEventListener('visibilitychange', flush);
            held.clear();
        },
    };
}

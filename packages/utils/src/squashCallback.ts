type Entry = {
    timestamp: number;
    result: Promise<unknown>;
};

const CACHE = new Map<string, Entry>();

function evict(key: string, entry: Entry) {
    // A newer call may have replaced the entry under the same key.
    if (CACHE.get(key) === entry) CACHE.delete(key);
}

export function squashCallback<T extends (...args: unknown[]) => Promise<unknown>>(
    callback: T,
    options?: {
        expiration?: number;
        resolver?: (...args: Parameters<T>) => string;
    },
) {
    return (...args: Parameters<T>): ReturnType<T> => {
        const { expiration = 1000, resolver = (...args: Parameters<T>) => args.join(',') } = options ?? {};

        const key = resolver(...args);
        const hit = CACHE.get(key);
        if (hit && hit.timestamp + expiration > Date.now()) return hit.result as ReturnType<T>;

        const result = callback(...args);
        const entry: Entry = { timestamp: Date.now(), result };
        CACHE.set(key, entry);

        // Drop the entry once it expires or rejects so the map cannot grow with stale keys.
        setTimeout(() => evict(key, entry), expiration);
        result.catch(() => evict(key, entry));

        return result as ReturnType<T>;
    };
}

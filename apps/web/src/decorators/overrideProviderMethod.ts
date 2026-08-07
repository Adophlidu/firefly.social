import type { ClassType } from '#/types/utility.js';

/**
 * Replaces `target.prototype[key]` with `wrap(original)` — the shared
 * `Object.defineProperty` mechanics behind every method-override decorator in
 * this directory. Each call site keeps its own wrapping logic; only the
 * prototype-patching boilerplate is shared.
 */
export function overrideProviderMethod<TInstance, K extends keyof TInstance, TOverride>(
    target: ClassType<TInstance>,
    key: K,
    wrap: (original: TInstance[K]) => TOverride,
): void {
    const original = target.prototype[key] as TInstance[K];
    Object.defineProperty(target.prototype, key, { value: wrap(original) });
}

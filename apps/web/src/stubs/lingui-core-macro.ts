// Runtime stub for @lingui/core/macro used in Vitest (no SWC/Babel macro transform).
// Returns the raw message so helpers are testable without i18n context.
export function t(strings: TemplateStringsArray | { message: string }, ...values: unknown[]): string {
    // The descriptor form, t({ message, context }), carries the message directly.
    if (!Array.isArray(strings)) return (strings as { message: string }).message;

    return (strings as TemplateStringsArray).reduce(
        (acc, str, i) => acc + str + (i < values.length ? String(values[i]) : ''),
        '',
    );
}

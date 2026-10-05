// Runtime stub for @lingui/core/macro used in Vitest (no SWC/Babel macro transform).
// Returns the raw template string so helpers are testable without i18n context.
export function t(strings: TemplateStringsArray, ...values: unknown[]): string {
    return strings.reduce((acc, str, i) => acc + str + (i < values.length ? String(values[i]) : ''), '');
}

export function plural(value: number, options: { one: string; other: string; zero?: string }): string {
    const template = value === 0 && options.zero ? options.zero : value === 1 ? options.one : options.other;
    return template.replaceAll('#', String(value));
}

export function msg(strings: TemplateStringsArray, ...values: unknown[]): { id: string; message: string } {
    const message = t(strings, ...values);
    return { id: message, message };
}

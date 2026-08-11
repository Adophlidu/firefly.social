// Runtime stub for @lingui/react/macro used in Vitest (no SWC/Babel macro transform).
// Renders children as-is / returns the raw template string, so components are
// testable without i18n context.
import type { ReactNode } from 'react';

export function Trans({ children }: { children: ReactNode }) {
    return children;
}

function t(strings: TemplateStringsArray, ...values: unknown[]): string {
    return strings.reduce((acc, str, i) => acc + str + (i < values.length ? String(values[i]) : ''), '');
}

export function useLingui() {
    return { t };
}

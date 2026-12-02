// Runtime stub for @lingui/react/macro used in Vitest (no SWC/Babel macro transform).
// Renders the source-language text so components are testable without an i18n provider.
import { createElement, Fragment, type ReactNode } from 'react';

export function Trans({ children }: { children?: ReactNode }) {
    return createElement(Fragment, null, children);
}

export function Plural({ value, one, other }: { value: number; one: ReactNode; other: ReactNode }) {
    return createElement(Fragment, null, value === 1 ? one : other);
}

export function useLingui() {
    return {
        i18n: { locale: 'en' },
        t: (strings: TemplateStringsArray, ...values: unknown[]) =>
            strings.reduce((acc, str, i) => acc + str + (i < values.length ? String(values[i]) : ''), ''),
    };
}

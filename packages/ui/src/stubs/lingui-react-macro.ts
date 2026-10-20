// Runtime stub for @lingui/react/macro used in Vitest (no SWC/Babel macro transform).
// Renders the source-language text so components are testable without an i18n provider.
import { createElement, Fragment, type ReactNode } from 'react';

export function Trans({ children }: { children?: ReactNode }) {
    return createElement(Fragment, null, children);
}

export function Plural({ value, one, other }: { value: number; one: ReactNode; other: ReactNode }) {
    return createElement(Fragment, null, value === 1 ? one : other);
}

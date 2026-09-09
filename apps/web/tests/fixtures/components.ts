import { createElement, type HTMLAttributes, type ReactNode } from 'react';

/**
 * Shared React stubs for `vi.mock` factories.
 *
 * `vi.mock` is hoisted above the imports, so a factory may only reference these
 * bindings when this module is imported BEFORE the module under test. Keep the
 * `@tests/fixtures/*` import first in the import block of the test file.
 */

/** Renders nothing. Stands in for a child component whose output the test ignores. */
export function NullComponent() {
    return null;
}

/** Renders its children unchanged. Stands in for a transparent wrapper component. */
export function PassthroughComponent({ children }: { children?: ReactNode }) {
    return children;
}

/** Renders an anchor. Stands in for `#/components/Link.js`, which forwards its props to `<a>`. */
export function AnchorLink({
    children,
    href,
    ...props
}: HTMLAttributes<HTMLAnchorElement> & { children?: ReactNode; href: string }) {
    return createElement('a', { ...props, href }, children);
}

/** Renders a `<div data-testid>` around its children, so a test can locate the stub in the tree. */
export function createTestIdComponent(testId: string) {
    return function TestIdComponent({ children }: { children?: ReactNode }) {
        return createElement('div', { 'data-testid': testId }, children);
    };
}

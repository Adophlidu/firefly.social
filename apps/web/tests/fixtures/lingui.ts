import { createElement } from 'react';

import { PassthroughComponent } from '@tests/fixtures/components.js';

/**
 * Module shape for `vi.mock('@lingui/react/macro', () => createLinguiMacroMock())`.
 *
 * `Trans` renders its children verbatim and `Select` picks the `_<value>` label,
 * matching what the SWC macro compiles to for the plain-string cases tests use.
 *
 * Call it inside the arrow, never as a bare `vi.mock(path, createLinguiMacroMock)`
 * reference: `vi.mock` is hoisted above the imports, so the bare reference would be
 * dereferenced before this module has been initialised.
 */
export function createLinguiMacroMock() {
    return {
        Trans: PassthroughComponent,
        Select: ({ value, other, ...labels }: { value: string; other: string; [key: string]: string }) =>
            createElement('span', null, labels[`_${value}`] ?? other),
    };
}

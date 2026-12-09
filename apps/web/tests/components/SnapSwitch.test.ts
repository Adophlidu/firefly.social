// @vitest-environment jsdom

import { SnapContextProvider } from '@dimensiondev/ui/post-links/snap/SnapContext';
import { SnapSwitch } from '@dimensiondev/ui/post-links/snap/SnapSwitch';
import type { SnapSwitchProps } from '@dimensiondev/workers-snap';
import { cleanup, fireEvent, render } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, describe, expect, test } from 'vitest';

function renderSwitches(...switches: SnapSwitchProps[]) {
    return render(
        createElement(
            SnapContextProvider,
            null,
            switches.map((props) => createElement(SnapSwitch, { key: props.name, props, accent: 'purple' })),
        ),
    );
}

describe('SnapSwitch', () => {
    afterEach(cleanup);

    test('is named after its label', () => {
        const view = renderSwitches({ name: 'notify', label: 'Notify me' }, { name: 'public', label: 'Public' });

        const control = view.getByRole('switch', { name: 'Notify me' });
        expect(control).not.toBe(view.getByRole('switch', { name: 'Public' }));
        expect(control.getAttribute('aria-checked')).toBe('false');
        fireEvent.click(control);
        expect(control.getAttribute('aria-checked')).toBe('true');
    });

    test('falls back to the field name without a label', () => {
        const view = renderSwitches({ name: 'dark_mode', defaultChecked: true });

        expect(view.getByRole('switch', { name: 'dark_mode' }).getAttribute('aria-checked')).toBe('true');
    });
});

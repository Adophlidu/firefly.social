// @vitest-environment jsdom

import { SettingRow } from '@dimensiondev/ui/SettingRow';
import { Switch } from '@dimensiondev/ui/Switch';
import { cleanup, fireEvent, render } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, describe, expect, test, vi } from 'vitest';

describe('SettingRow', () => {
    afterEach(cleanup);

    test('names and describes its switch, and the text does not toggle it', () => {
        const onChange = vi.fn();
        const view = render(
            createElement(SettingRow, {
                title: 'Likes',
                description: 'When someone likes your post',
                control: createElement(Switch, { checked: false, onChange }),
            }),
        );

        const control = view.getByRole('switch', { name: 'Likes', description: 'When someone likes your post' });
        fireEvent.click(view.getByText('Likes'));
        expect(onChange).not.toHaveBeenCalled();

        fireEvent.click(control);
        expect(onChange).toHaveBeenCalledWith(true);
    });

    test('gives each row its own name', () => {
        const row = (title: string) =>
            createElement(SettingRow, { key: title, title, control: createElement(Switch, { checked: true }) });
        const view = render(createElement('div', null, [row('Tips'), row('Swaps')]));

        expect(view.getByRole('switch', { name: 'Tips' })).not.toBe(view.getByRole('switch', { name: 'Swaps' }));
    });
});

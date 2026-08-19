/// @vitest-environment jsdom

import { resolveKlineMessages } from '@dimensiondev/kline-core/react';
import { describe, expect, it } from 'vitest';

import { resolvePerpsChartChangeType } from '#/components/Perps/perpsChartTelemetry.js';

const messages = resolveKlineMessages('en');

describe('resolvePerpsChartChangeType', () => {
    it('identifies a range preset selected from the range dropdown', () => {
        const root = document.createElement('section');
        root.innerHTML = `
            <button aria-label="${messages['toolbar.range.label']}" aria-expanded="true"></button>
            <div role="menuitem">1W</div>
        `;

        const menuItem = root.querySelector('[role="menuitem"]');
        expect(menuItem).not.toBeNull();
        expect(resolvePerpsChartChangeType(menuItem!, root, messages)).toBe('range');
    });

    it('does not treat a daily interval as a range selection', () => {
        const root = document.createElement('section');
        root.innerHTML = `
            <button aria-label="${messages['toolbar.interval.label']}" aria-expanded="true"></button>
            <div role="menuitemradio">1D</div>
        `;

        const menuItem = root.querySelector('[role="menuitemradio"]');
        expect(menuItem).not.toBeNull();
        expect(resolvePerpsChartChangeType(menuItem!, root, messages)).toBeUndefined();
    });

    it('continues to identify inline range buttons', () => {
        const root = document.createElement('section');
        const button = document.createElement('button');
        button.setAttribute('aria-label', 'Show last 1M');
        root.append(button);

        expect(resolvePerpsChartChangeType(button, root, messages)).toBe('range');
    });
});

/// @vitest-environment jsdom

import { cleanup, render } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, describe, expect, it } from 'vitest';

import { PerpsRollingNumber } from '#/components/Perps/PerpsRollingNumber.js';

afterEach(cleanup);

describe('PerpsRollingNumber', () => {
    it('renders the first value without an animation', () => {
        const { container } = render(createElement(PerpsRollingNumber, { value: '100.00', numericValue: 100 }));

        expect(container.textContent).toBe('100.00');
        expect(container.querySelector('[aria-hidden]')).toBeNull();
    });

    it('rolls upward for increases and downward for decreases', () => {
        const { container, rerender } = render(
            createElement(PerpsRollingNumber, { value: '100.00', numericValue: 100 }),
        );

        rerender(createElement(PerpsRollingNumber, { value: '101.00', numericValue: 101 }));
        expect(container.querySelector('[aria-hidden]')?.textContent).toBe('100.00');
        expect(container.lastElementChild?.lastElementChild?.className).toContain('rollingNumberInUp');

        rerender(createElement(PerpsRollingNumber, { value: '99.00', numericValue: 99 }));
        expect(container.querySelector('[aria-hidden]')?.textContent).toBe('101.00');
        expect(container.lastElementChild?.lastElementChild?.className).toContain('rollingNumberInDown');
    });
});

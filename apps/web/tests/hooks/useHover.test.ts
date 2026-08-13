/// @vitest-environment jsdom
import { useHover } from '@dimensiondev/hooks/useHover';
import { fireEvent, render, screen } from '@testing-library/react';
import { createElement, useRef } from 'react';
import { describe, expect, test } from 'vitest';

function Probe() {
    const ref = useRef<HTMLDivElement>(null);
    const hovered = useHover(ref);
    return createElement('div', { ref, 'data-testid': 'target' }, String(hovered));
}

describe('useHover', () => {
    test('starts false and tracks mouseenter/mouseleave on the ref element', () => {
        render(createElement(Probe));
        const target = screen.getByTestId('target');
        expect(target.textContent).toBe('false');

        fireEvent.mouseEnter(target);
        expect(target.textContent).toBe('true');

        fireEvent.mouseLeave(target);
        expect(target.textContent).toBe('false');
    });
});

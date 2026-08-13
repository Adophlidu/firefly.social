/// @vitest-environment jsdom
import { useOnClickOutside } from '@dimensiondev/hooks/useOnClickOutside';
import { fireEvent, render, screen } from '@testing-library/react';
import { createElement, useRef } from 'react';
import { describe, expect, test, vi } from 'vitest';

function Probe({ onOutside }: { onOutside: () => void }) {
    const ref = useRef<HTMLDivElement>(null);
    useOnClickOutside(ref, onOutside);
    return createElement('div', null, [
        createElement('div', { key: 'inside', ref, 'data-testid': 'inside' }, 'inside'),
        createElement('div', { key: 'outside', 'data-testid': 'outside' }, 'outside'),
    ]);
}

describe('useOnClickOutside', () => {
    test('fires on mousedown outside the ref and ignores mousedown inside', () => {
        const onOutside = vi.fn();
        render(createElement(Probe, { onOutside }));

        fireEvent.mouseDown(screen.getByTestId('inside'));
        expect(onOutside).not.toHaveBeenCalled();

        fireEvent.mouseDown(screen.getByTestId('outside'));
        expect(onOutside).toHaveBeenCalledTimes(1);
    });
});

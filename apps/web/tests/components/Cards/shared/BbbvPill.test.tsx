/// @vitest-environment jsdom

import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, test, vi } from 'vitest';

import { BbbvPill } from '#/components/Cards/shared/BbbvPill.js';

vi.mock('@dimensiondev/assets/info-outline.svg', () => ({ default: () => null }));
vi.mock('@dimensiondev/ui/Tooltip', () => ({
    Tooltip: ({ children }: { children: React.ReactNode }) => children,
}));

afterEach(cleanup);

describe('BbbvPill', () => {
    test('formats the BBBV from cents', () => {
        const { container } = render(<BbbvPill valueInCents="32500" />);
        expect(container.textContent).toBe('BBBV $325');
    });

    test('keeps cents when present', () => {
        const { container } = render(<BbbvPill valueInCents="6385" />);
        expect(container.textContent).toBe('BBBV $63.85');
    });

    test('shows the placeholder without a value', () => {
        const { container } = render(<BbbvPill valueInCents={null} />);
        expect(container.textContent).toBe('BBBV $--');
    });

    test('renders the focusable info icon only with withInfo', () => {
        const { rerender } = render(<BbbvPill valueInCents="100" />);
        expect(screen.queryByLabelText('What is BBBV?')).toBeNull();
        rerender(<BbbvPill valueInCents="100" withInfo />);
        expect(screen.getByLabelText('What is BBBV?').getAttribute('tabindex')).toBe('0');
    });
});

/// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { PackInfo } from '#/components/Cards/Pack/PackInfo.js';

afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
});

function mockLayout(scrollHeight: number, clientHeight: number) {
    vi.spyOn(HTMLElement.prototype, 'scrollHeight', 'get').mockReturnValue(scrollHeight);
    vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(clientHeight);
}

describe('PackInfo', () => {
    it('hides the toggle when the description fits in six lines', () => {
        mockLayout(64, 64);
        render(<PackInfo description="Ready to start the chase?" />);
        expect(screen.getByText('Ready to start the chase?')).toBeTruthy();
        expect(screen.queryByRole('button')).toBeNull();
    });

    it('offers Show more when the text overflows and toggles the clamp', () => {
        mockLayout(240, 96);
        render(<PackInfo description={'Line one\n\nLine two'} />);

        const paragraph = screen.getByText(/Line one/);
        expect(paragraph.className).toContain('line-clamp-6');
        expect(paragraph.className).toContain('whitespace-pre-line');

        const toggle = screen.getByRole('button', { name: 'Show more' });
        expect(toggle.getAttribute('aria-expanded')).toBe('false');

        fireEvent.click(toggle);
        expect(paragraph.className).not.toContain('line-clamp-6');
        expect(screen.getByRole('button', { name: 'Show less' }).getAttribute('aria-expanded')).toBe('true');

        fireEvent.click(screen.getByRole('button', { name: 'Show less' }));
        expect(paragraph.className).toContain('line-clamp-6');
    });

    it('renders nothing without a description', () => {
        const { container } = render(<PackInfo description="   " />);
        expect(container.innerHTML).toBe('');
    });
});

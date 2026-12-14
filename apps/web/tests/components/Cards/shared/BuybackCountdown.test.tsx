/// @vitest-environment jsdom

import { act, cleanup, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { BuybackCountdown } from '#/components/Cards/shared/BuybackCountdown.js';

const NOW = new Date('2026-09-28T00:00:00Z').getTime();
const MINUTE = 60_000;

beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
});

afterEach(() => {
    cleanup();
    vi.useRealTimers();
});

describe('BuybackCountdown', () => {
    test('renders hours and zero-padded minutes', () => {
        const expiresAt = new Date(NOW + (21 * 60 + 30) * MINUTE).toISOString();
        const { container } = render(<BuybackCountdown expiresAt={expiresAt} />);
        expect(container.textContent).toBe('Expires in: 21h:30m');
    });

    test('pads single-digit minutes', () => {
        const { container } = render(<BuybackCountdown expiresAt={NOW + 65 * MINUTE} />);
        expect(container.textContent).toBe('Expires in: 1h:05m');
    });

    test('ticks down and calls onExpire once when the deadline passes', () => {
        const onExpire = vi.fn();
        const { container } = render(<BuybackCountdown expiresAt={NOW + MINUTE} onExpire={onExpire} />);
        expect(container.textContent).toBe('Expires in: 0h:01m');

        act(() => {
            vi.advanceTimersByTime(MINUTE + 30_000);
        });

        expect(container.textContent).toBe('');
        expect(onExpire).toHaveBeenCalledTimes(1);
    });

    test('renders nothing without a deadline', () => {
        const { container } = render(<BuybackCountdown expiresAt={null} />);
        expect(container.textContent).toBe('');
    });

    test('fires onExpire right away for an expired offer', () => {
        const onExpire = vi.fn();
        const { container } = render(<BuybackCountdown expiresAt={NOW - MINUTE} onExpire={onExpire} />);
        expect(container.textContent).toBe('');
        expect(onExpire).toHaveBeenCalledTimes(1);
    });
});

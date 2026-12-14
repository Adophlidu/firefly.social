// @vitest-environment jsdom

import { act, createElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { CardsBuybackCountdown } from '#/components/Cards/CardsBuybackCountdown.js';

import { mount } from './render.js';

let view: ReturnType<typeof mount> | undefined;

beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-10-09T00:00:00Z'));
});

afterEach(() => {
    view?.unmount();
    view = undefined;
    vi.useRealTimers();
});

describe('CardsBuybackCountdown', () => {
    it('rounds minutes up and refreshes every 30 s', () => {
        const expiresAt = Date.now() + 2 * 3_600_000 + 90_000;
        view = mount(createElement(CardsBuybackCountdown, { expiresAt }));
        expect(view.container.textContent).toBe('Expires in: 2h:02m');

        act(() => vi.advanceTimersByTime(30_000));
        expect(view.container.textContent).toBe('Expires in: 2h:01m');
    });

    it('calls onExpire once at the deadline and renders nothing after it', () => {
        const onExpire = vi.fn();
        view = mount(createElement(CardsBuybackCountdown, { expiresAt: Date.now() + 40_000, onExpire }));
        expect(view.container.textContent).toBe('Expires in: 0h:01m');

        act(() => vi.advanceTimersByTime(30_000));
        expect(onExpire).not.toHaveBeenCalled();
        act(() => vi.advanceTimersByTime(10_000));

        expect(onExpire).toHaveBeenCalledTimes(1);
        expect(view.container.textContent).toBe('');
    });

    it('renders nothing without a deadline', () => {
        view = mount(createElement(CardsBuybackCountdown, { expiresAt: null }));
        expect(view.container.textContent).toBe('');
    });
});

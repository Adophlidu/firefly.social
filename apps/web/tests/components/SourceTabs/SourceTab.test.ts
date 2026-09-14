/// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createElement, forwardRef, type ReactNode } from 'react';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

import { SourceTab } from '#/components/SourceTabs/SourceTab.js';

vi.mock('#/components/Link.js', () => ({
    Link: forwardRef<HTMLAnchorElement, { children?: ReactNode; href: string; onClick?: () => void }>(function TestLink(
        { children, ...props },
        ref,
    ) {
        return createElement('a', { ...props, ref }, children);
    }),
}));

vi.mock('#/providers/telemetry/index.js', () => ({
    TelemetryProvider: { captureEventInSafe: vi.fn() },
}));

const scrollIntoView = vi.fn();

beforeAll(() => {
    HTMLElement.prototype.scrollIntoView = scrollIntoView;
});

afterEach(() => {
    cleanup();
    scrollIntoView.mockClear();
});

function renderTab(isActive: boolean) {
    return render(createElement(SourceTab, { isActive, href: '/token/evm/1/0xabc' }, 'Holders'));
}

describe('SourceTab', () => {
    it('does not scroll into view when mounted already active', () => {
        renderTab(true);
        expect(scrollIntoView).not.toHaveBeenCalled();
    });

    it('does not scroll when activation flips without a click (data-driven default tab)', () => {
        const view = renderTab(false);

        view.rerender(createElement(SourceTab, { isActive: true, href: '/token/evm/1/0xabc' }, 'Holders'));
        expect(scrollIntoView).not.toHaveBeenCalled();
    });

    it('scrolls into view on click', () => {
        renderTab(false);

        fireEvent.click(screen.getByRole('link', { name: 'Holders' }));
        expect(scrollIntoView).toHaveBeenCalledTimes(1);
    });
});

import { vi } from 'vitest';

// jsdom does not implement matchMedia. MoreActionMenu (useIsMedium) and FilterChips
// (framer-motion useReducedMotion) both call it during render; without a stub the suite
// throws TypeError before assertions run.
if (typeof window !== 'undefined' && typeof window.matchMedia !== 'function') {
    Object.defineProperty(window, 'matchMedia', {
        configurable: true,
        writable: true,
        value: vi.fn((query: string) => ({
            media: query,
            matches: false,
            onchange: null,
            addListener: vi.fn(),
            removeListener: vi.fn(),
            addEventListener: vi.fn(),
            removeEventListener: vi.fn(),
            dispatchEvent: vi.fn(),
        })),
    });
}

// jsdom also lacks ResizeObserver. Tabs, FilterChipsIndicator and several menus
// construct one on mount; without a stub those suites throw before assertions.
if (typeof globalThis.ResizeObserver === 'undefined') {
    globalThis.ResizeObserver = class {
        observe() {}
        unobserve() {}
        disconnect() {}
    } as unknown as typeof ResizeObserver;
}

// jsdom has no element scrolling. TierTabs scrolls the selected tier into view on mount.
if (typeof Element !== 'undefined' && typeof Element.prototype.scrollTo !== 'function') {
    Element.prototype.scrollTo = function scrollTo() {};
}

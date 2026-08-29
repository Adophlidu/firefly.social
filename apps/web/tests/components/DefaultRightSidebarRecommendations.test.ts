// @vitest-environment jsdom

import { cleanup, render } from '@testing-library/react';
import { createElement, Fragment, type ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

const {
    advertisement,
    calendar,
    isDesktop,
    isLogin,
    isWithinDiscover,
    suggestedChannels,
    suggestedFollows,
    useIsLarge,
    useIsLogin,
} = vi.hoisted(() => ({
    advertisement: vi.fn(() => null),
    calendar: vi.fn(() => null),
    isDesktop: { value: false },
    isLogin: { value: true },
    isWithinDiscover: { value: true },
    suggestedChannels: vi.fn(() => null),
    suggestedFollows: vi.fn(() => null),
    useIsLarge: vi.fn(() => false),
    useIsLogin: vi.fn(() => true),
}));

vi.mock('#/components/HomeAdvertisement.js', () => ({ HomeAdvertisement: advertisement }));

vi.mock('@dimensiondev/hooks/useMediaQuery', () => ({ useIsLarge }));
vi.mock('#/hooks/useIsLogin.js', () => ({ useIsLogin }));
vi.mock('@dimensiondev/ui/Section', () => ({
    Section: ({ children }: { children?: ReactNode }) => createElement(Fragment, null, children),
}));
vi.mock('#/components/Calendar/Calendar.js', () => ({ Calendar: calendar }));
vi.mock('#/components/SuggestedChannels/SuggestedChannels.js', () => ({ SuggestedChannels: suggestedChannels }));
vi.mock('#/components/SuggestedFollows/SuggestedFollows.js', () => ({ SuggestedFollows: suggestedFollows }));
vi.mock('#/components/WithinDiscover.js', () => ({
    WithinDiscover: ({ children, otherwise }: { children?: ReactNode; otherwise?: ReactNode }) =>
        createElement(Fragment, null, isWithinDiscover.value ? children : otherwise),
}));

import { DefaultRightSidebarRecommendations } from '#/components/DefaultRightSidebarRecommendations.js';

describe('DefaultRightSidebarRecommendations', () => {
    beforeEach(() => {
        isDesktop.value = false;
        isLogin.value = true;
        isWithinDiscover.value = true;
        useIsLarge.mockImplementation(() => isDesktop.value);
        useIsLogin.mockImplementation(() => isLogin.value);
        useIsLarge.mockClear();
        useIsLogin.mockClear();
        advertisement.mockClear();
        calendar.mockClear();
        suggestedChannels.mockClear();
        suggestedFollows.mockClear();
    });

    afterEach(cleanup);

    test('does not mount request-heavy content below the desktop breakpoint', () => {
        render(createElement(DefaultRightSidebarRecommendations));

        expect(useIsLarge).toHaveBeenCalledOnce();
        expect(advertisement).not.toHaveBeenCalled();
        expect(calendar).not.toHaveBeenCalled();
        expect(suggestedChannels).not.toHaveBeenCalled();
        expect(suggestedFollows).not.toHaveBeenCalled();
    });

    test('mounts the route-specific content on desktop', () => {
        isDesktop.value = true;
        render(createElement(DefaultRightSidebarRecommendations));

        expect(advertisement).toHaveBeenCalledOnce();
        expect(calendar).toHaveBeenCalledOnce();
        expect(suggestedChannels).not.toHaveBeenCalled();
        expect(suggestedFollows).not.toHaveBeenCalled();
    });

    test('mounts suggestions instead of the calendar outside discover routes on desktop', () => {
        isDesktop.value = true;
        isWithinDiscover.value = false;
        render(createElement(DefaultRightSidebarRecommendations));

        expect(advertisement).toHaveBeenCalledOnce();
        expect(calendar).not.toHaveBeenCalled();
        expect(suggestedChannels).toHaveBeenCalledOnce();
        expect(suggestedFollows).toHaveBeenCalledOnce();
    });

    test('does not mount suggestions outside discover routes on desktop when signed out', () => {
        isDesktop.value = true;
        isWithinDiscover.value = false;
        isLogin.value = false;
        render(createElement(DefaultRightSidebarRecommendations));

        expect(advertisement).toHaveBeenCalledOnce();
        expect(calendar).not.toHaveBeenCalled();
        expect(suggestedChannels).not.toHaveBeenCalled();
        expect(suggestedFollows).not.toHaveBeenCalled();
    });

    test('does not mount the calendar on discover routes on desktop when signed out', () => {
        isDesktop.value = true;
        isLogin.value = false;
        render(createElement(DefaultRightSidebarRecommendations));

        expect(advertisement).toHaveBeenCalledOnce();
        expect(calendar).not.toHaveBeenCalled();
        expect(suggestedChannels).not.toHaveBeenCalled();
        expect(suggestedFollows).not.toHaveBeenCalled();
    });
});

/// @vitest-environment jsdom

import { cleanup, render, screen } from '@testing-library/react';
import { createElement, type ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { ExploreSubnav } from '#/components/Explores/ExploreSubnav.js';

const { navigationState } = vi.hoisted(() => ({
    navigationState: { explore: 'prediction', source: 'trending' as string | undefined },
}));

vi.mock('#/esm/navigation.js', () => ({
    useParams: () => navigationState,
}));

vi.mock('#/components/Explores/ExploreSourceTabs.js', () => ({
    ExploreSourceTabs: () => createElement('div', { 'data-testid': 'source-tabs' }),
}));

vi.mock('#/components/SourceNav/PredictionSourceNav.js', () => ({
    PredictionSourceNav: () => createElement('div', { 'data-testid': 'prediction-source-nav' }),
}));

vi.mock('#/components/SourceNav/ExploreSourceNav.js', () => ({
    ExploreSourceNav: () => createElement('div', { 'data-testid': 'explore-source-nav' }),
}));

vi.mock('#/components/NoSSR.js', () => ({
    NoSSR: ({ children }: { children: ReactNode }) => createElement('div', { 'data-testid': 'no-ssr' }, children),
}));

afterEach(() => {
    cleanup();
    navigationState.explore = 'prediction';
    navigationState.source = 'trending';
});

describe('ExploreSubnav', () => {
    it('keeps the fixed prediction tabs in the renderable route shell', () => {
        render(createElement(ExploreSubnav));

        expect(screen.getByTestId('prediction-source-nav').closest('[data-testid="no-ssr"]')).toBeNull();
    });

    it('keeps profile-dependent source navigation client-only', () => {
        navigationState.explore = 'users';
        navigationState.source = 'x';
        render(createElement(ExploreSubnav));

        expect(screen.getByTestId('no-ssr').contains(screen.getByTestId('explore-source-nav'))).toBe(true);
    });
});

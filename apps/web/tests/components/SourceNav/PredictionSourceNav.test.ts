/// @vitest-environment jsdom

import { cleanup, render, screen } from '@testing-library/react';
import { createElement, forwardRef, type ReactNode } from 'react';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

import { PredictionSourceNav } from '#/components/SourceNav/PredictionSourceNav.js';

const { queryState } = vi.hoisted(() => ({
    queryState: { data: undefined },
}));

vi.mock('@tanstack/react-query', () => ({
    useQuery: () => queryState,
}));

vi.mock('@dimensiondev/assets/arrow-line-down.svg', () => ({
    default: () => createElement('svg'),
}));

vi.mock('#/esm/navigation.js', () => ({
    useParams: () => ({ source: 'trending' }),
}));

vi.mock('#/esm/Link.js', () => ({
    Link: forwardRef<
        HTMLAnchorElement,
        { children?: ReactNode; href: string; prefetch?: boolean; className?: string; onClick?: () => void }
    >(function TestLink({ children, href, prefetch, ...props }, ref) {
        return createElement('a', { ...props, ref, href, 'data-prefetch': String(prefetch) }, children);
    }),
}));

vi.mock('#/providers/firefly/prediction/getEventSlugList.js', () => ({
    getEventSlugListForWeb: vi.fn(),
}));

vi.mock('#/providers/telemetry/capturePolymarketEvent.js', () => ({
    captureExplorePredictionsCategoryClick: vi.fn(),
}));

beforeAll(() => {
    HTMLElement.prototype.scrollIntoView = vi.fn();
});

afterEach(() => {
    cleanup();
});

describe('PredictionSourceNav', () => {
    it('renders fixed categories while the remote category list is loading', () => {
        render(createElement(PredictionSourceNav));

        const trending = screen.getByRole('link', { name: 'Trending' });
        const newest = screen.getByRole('link', { name: 'New' });

        expect(trending.getAttribute('href')).toContain('/explore/prediction/trending');
        expect(newest.getAttribute('href')).toContain('/explore/prediction/new');
        expect(trending.getAttribute('data-prefetch')).toBe('true');
        expect(newest.getAttribute('data-prefetch')).toBe('true');
    });
});

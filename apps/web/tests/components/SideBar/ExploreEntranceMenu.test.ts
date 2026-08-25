/// @vitest-environment jsdom

import { cleanup, render } from '@testing-library/react';
import { createElement, type ComponentType, type ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { ExploreEntranceMenu } from '#/components/SideBar/ExploreEntranceMenu.js';

const { linkProps } = vi.hoisted(() => ({
    linkProps: vi.fn(),
}));

vi.mock('@dimensiondev/assets/explore.selected.svg', () => ({
    default: () => createElement('svg'),
}));

vi.mock('@dimensiondev/assets/explore.svg', () => ({
    default: () => createElement('svg'),
}));

vi.mock('@dimensiondev/ui/BaseMenuItem', () => ({
    BaseMenuItem: ({ href, LinkComponent }: { href: string; LinkComponent: ComponentType<{ href: string }> }) =>
        createElement(LinkComponent, { href }),
}));

vi.mock('#/components/Link.js', () => ({
    Link: (props: { href: string; prefetch?: boolean; children?: ReactNode }) => {
        linkProps(props);
        return createElement('a', { href: props.href }, props.children);
    },
}));

vi.mock('#/hooks/useExploreTabs.js', () => ({
    useExploreTabs: () => [],
}));

afterEach(() => {
    cleanup();
    linkProps.mockClear();
});

describe('ExploreEntranceMenu', () => {
    it('fully prefetches the canonical Explore landing route', () => {
        render(createElement(ExploreEntranceMenu, { isSelected: false, collapsed: false }));

        expect(linkProps).toHaveBeenCalledWith(
            expect.objectContaining({
                href: '/explore/prediction/trending',
                prefetch: true,
            }),
        );
    });
});

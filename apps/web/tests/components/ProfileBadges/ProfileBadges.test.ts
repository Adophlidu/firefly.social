import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, test, vi } from 'vitest';

import {
    type ProfileBadgeDefinition,
    ProfileBadgePlacement,
    ProfileBadgeSurface,
    type ProfileBadgeTarget,
} from '#/components/ProfileBadges/types.js';

const registry = vi.hoisted((): Array<ProfileBadgeDefinition<unknown>> => []);

vi.mock('#/components/ProfileBadges/registry.js', () => ({ PROFILE_BADGES: registry }));

import { ProfileBadges } from '#/components/ProfileBadges/index.js';

function defineBadge(key: string, overrides: Partial<ProfileBadgeDefinition<string>> = {}) {
    return {
        key,
        surfaces: [ProfileBadgeSurface.ProfilePage],
        query: () => ({ queryKey: [key], queryFn: async () => key }),
        render: (label: string, className?: string) => createElement('i', { className }, label),
        ...overrides,
    } as ProfileBadgeDefinition<unknown>;
}

const TARGET: ProfileBadgeTarget = { type: 'wallet', address: '0x0' };

function render(
    cache: Record<string, string | null>,
    surface = ProfileBadgeSurface.ProfilePage,
    placement?: ProfileBadgePlacement,
) {
    const queryClient = new QueryClient();
    for (const [key, value] of Object.entries(cache)) queryClient.setQueryData([key], value);
    return renderToStaticMarkup(
        createElement(
            QueryClientProvider,
            { client: queryClient },
            createElement(ProfileBadges, { surface, target: TARGET, placement, className: 'shrink-0' }),
        ),
    );
}

describe('ProfileBadges', () => {
    test('renders every badge with data, in registry order, passing the className through', () => {
        registry.splice(0, registry.length, defineBadge('a'), defineBadge('b'));

        expect(render({ a: 'a', b: 'b' })).toBe('<i class="shrink-0">a</i><i class="shrink-0">b</i>');
    });

    test('renders nothing for a badge the target does not hold', () => {
        registry.splice(0, registry.length, defineBadge('a'), defineBadge('b'));

        expect(render({ a: null, b: 'b' })).toBe('<i class="shrink-0">b</i>');
    });

    test('skips disabled badges and badges that do not apply to the target', () => {
        registry.splice(
            0,
            registry.length,
            defineBadge('a', { enabled: () => false }),
            defineBadge('b', { query: () => null }),
            defineBadge('c'),
        );

        expect(render({ a: 'a', b: 'b', c: 'c' })).toBe('<i class="shrink-0">c</i>');
    });

    test('renders a badge only on the surfaces it lists', () => {
        registry.splice(
            0,
            registry.length,
            defineBadge('a', { surfaces: [ProfileBadgeSurface.ProfilePage] }),
            defineBadge('b', { surfaces: [ProfileBadgeSurface.Post, ProfileBadgeSurface.ProfilePage] }),
        );

        expect(render({ a: 'a', b: 'b' }, ProfileBadgeSurface.Post)).toBe('<i class="shrink-0">b</i>');
        expect(render({ a: 'a', b: 'b' }, ProfileBadgeSurface.Activity)).toBe('');
    });

    test('renders name badges by default and avatar badges only in the avatar slot', () => {
        registry.splice(
            0,
            registry.length,
            defineBadge('a'),
            defineBadge('b', { placement: ProfileBadgePlacement.Avatar }),
        );

        expect(render({ a: 'a', b: 'b' })).toBe('<i class="shrink-0">a</i>');
        expect(render({ a: 'a', b: 'b' }, ProfileBadgeSurface.ProfilePage, ProfileBadgePlacement.Avatar)).toBe(
            '<i class="shrink-0">b</i>',
        );
    });
});

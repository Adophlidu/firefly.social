/// @vitest-environment jsdom

import { AdvertisementSkeleton } from '@dimensiondev/ui/AdvertisementSkeleton';
import { CalendarCardSkeleton } from '@dimensiondev/ui/CalendarCardSkeleton';
import { CardSkeleton } from '@dimensiondev/ui/CardSkeleton';
import { cleanup, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { DefaultRightSidebarRecommendations } from '#/components/DefaultRightSidebarRecommendations.js';
import { ContentSegmentsProvider } from '#/contexts/ContentSegmentsContext.js';

const { advertisement, calendar, flagState, sidebarState, suggestedChannels, suggestedFollows } = vi.hoisted(() => ({
    advertisement: vi.fn(),
    calendar: vi.fn(),
    flagState: {
        activationGuide: false,
        calendar: true,
    },
    suggestedChannels: vi.fn(),
    suggestedFollows: vi.fn(),
    sidebarState: {
        viewportWidth: 820,
        isLogin: false,
        profilesReady: true,
        segments: ['posts'] as string[],
    },
}));

vi.mock('@dimensiondev/hooks/useMediaQuery', () => ({
    useMediaQuery: (query: string) => sidebarState.viewportWidth >= Number(query.match(/min-width: (\d+)px/)?.[1]),
}));
// The provider reads the (mocked) content column segments the way the (normal) layout does.
vi.mock('next/navigation.js', () => ({ useSelectedLayoutSegments: () => sidebarState.segments }));
vi.mock('#/constants/featureFlags.js', () => ({ FEATURE_FLAGS: flagState }));
vi.mock('#/hooks/useIsLogin.js', () => ({ useIsLogin: () => sidebarState.isLogin }));
vi.mock('#/hooks/usePersistedProfilesReady.js', () => ({
    usePersistedProfilesReady: () => sidebarState.profilesReady,
}));

// The three data-fetching children are `dynamic(…, { ssr: false })` (or render their own skeleton
// while loading), so their first paint is the skeleton reproduced here. Mounting them is observed
// through the spies while the markup stays the one the placeholders have to match.
vi.mock('#/components/HomeAdvertisement.js', () => ({
    HomeAdvertisement: () => {
        advertisement();
        return <AdvertisementSkeleton />;
    },
}));

vi.mock('#/components/Calendar/Calendar.js', () => ({
    Calendar: () => {
        calendar();
        return <CalendarCardSkeleton />;
    },
}));

vi.mock('#/components/SuggestedChannels/SuggestedChannels.js', () => ({
    SuggestedChannels: () => {
        suggestedChannels();
        return <CardSkeleton height={160} />;
    },
}));

vi.mock('#/components/SuggestedFollows/SuggestedFollows.js', () => ({
    SuggestedFollows: () => {
        suggestedFollows();
        return <CardSkeleton height={247} />;
    },
}));

function sectionTitles(container: HTMLElement) {
    return Array.from(container.querySelectorAll('section > h2')).map((x) => x.textContent);
}

describe('DefaultRightSidebarRecommendations', () => {
    beforeEach(() => {
        flagState.activationGuide = false;
        flagState.calendar = true;
        sidebarState.viewportWidth = 820;
        sidebarState.isLogin = false;
        sidebarState.profilesReady = true;
        sidebarState.segments = ['posts'];
        advertisement.mockClear();
        calendar.mockClear();
        suggestedChannels.mockClear();
        suggestedFollows.mockClear();
    });

    afterEach(cleanup);

    test('renders one structure for every breakpoint and login state while the session is unknown', () => {
        const markups = new Set<string>();
        // The session stays unknown until every persisted profile store has rehydrated, whatever
        // the login flag already claims.
        const unresolvedSessions = [
            { profilesReady: false, isLogin: false },
            { profilesReady: false, isLogin: true },
        ];

        for (const segments of [['posts'], ['(discover)']]) {
            for (const session of unresolvedSessions) {
                for (const viewportWidth of [820, 1024, 1280]) {
                    Object.assign(sidebarState, session, { segments, viewportWidth });
                    const { container } = render(
                        <ContentSegmentsProvider>
                            <DefaultRightSidebarRecommendations />
                        </ContentSegmentsProvider>,
                    );
                    markups.add(`${segments[0]}:${container.innerHTML}`);
                    cleanup();
                }
            }
        }

        // One markup per route, shared by every breakpoint/login combination of that route.
        expect(markups.size).toBe(2);
    });

    test('reserves the suggestion heights behind the session hint while the session is unknown', () => {
        sidebarState.profilesReady = false;
        sidebarState.viewportWidth = 1280;
        sidebarState.isLogin = true;

        const { container } = render(
            <ContentSegmentsProvider>
                <DefaultRightSidebarRecommendations />
            </ContentSegmentsProvider>,
        );

        const reserved = container.querySelector<HTMLElement>('[data-session-only]');
        expect(reserved).toBeTruthy();
        expect(Array.from(reserved!.children).map((x) => (x as HTMLElement).style.height)).toEqual(['247px', '160px']);
        expect(suggestedFollows).not.toHaveBeenCalled();
        expect(suggestedChannels).not.toHaveBeenCalled();
    });

    test('reserves the calendar section behind the session hint on discover routes', () => {
        sidebarState.profilesReady = false;
        sidebarState.viewportWidth = 1280;
        sidebarState.segments = ['(discover)'];

        const { container } = render(
            <ContentSegmentsProvider>
                <DefaultRightSidebarRecommendations />
            </ContentSegmentsProvider>,
        );

        const reserved = container.querySelector<HTMLElement>('[data-session-only]');
        expect(reserved).toBeTruthy();
        expect(sectionTitles(reserved!)).toEqual(['Web3 Calendar']);
        expect(calendar).not.toHaveBeenCalled();
    });

    test.each([1024, 1180, 1280])('mounts the suggestions for a signed-in visitor at %ipx', (width) => {
        sidebarState.viewportWidth = width;
        sidebarState.isLogin = true;

        const { container } = render(
            <ContentSegmentsProvider>
                <DefaultRightSidebarRecommendations />
            </ContentSegmentsProvider>,
        );

        expect(advertisement).toHaveBeenCalledOnce();
        expect(suggestedFollows).toHaveBeenCalledOnce();
        expect(suggestedChannels).toHaveBeenCalledOnce();
        expect(calendar).not.toHaveBeenCalled();
        expect(container.querySelector('[data-session-only]')).toBeNull();
    });

    test.each([1024, 1280])('mounts the calendar instead of the suggestions on discover routes at %ipx', (width) => {
        sidebarState.viewportWidth = width;
        sidebarState.isLogin = true;
        sidebarState.segments = ['(discover)'];

        const { container } = render(
            <ContentSegmentsProvider>
                <DefaultRightSidebarRecommendations />
            </ContentSegmentsProvider>,
        );

        expect(calendar).toHaveBeenCalledOnce();
        expect(suggestedFollows).not.toHaveBeenCalled();
        expect(suggestedChannels).not.toHaveBeenCalled();
        expect(sectionTitles(container)).toEqual(['Advertisement', 'Web3 Calendar']);
    });

    test('omits the calendar on discover routes while the calendar feature flag is off', () => {
        flagState.calendar = false;
        sidebarState.viewportWidth = 1280;
        sidebarState.isLogin = true;
        sidebarState.segments = ['(discover)'];

        const { container } = render(
            <ContentSegmentsProvider>
                <DefaultRightSidebarRecommendations />
            </ContentSegmentsProvider>,
        );

        expect(sectionTitles(container)).toEqual(['Advertisement']);
        expect(container.querySelector('[data-session-only]')).toBeNull();
        expect(calendar).not.toHaveBeenCalled();
        expect(suggestedFollows).not.toHaveBeenCalled();
        expect(suggestedChannels).not.toHaveBeenCalled();
    });

    test('keeps only the advertisement once the visitor is known to be signed out', () => {
        sidebarState.viewportWidth = 1280;

        const { container } = render(
            <ContentSegmentsProvider>
                <DefaultRightSidebarRecommendations />
            </ContentSegmentsProvider>,
        );

        expect(sectionTitles(container)).toEqual(['Advertisement']);
        expect(container.querySelector('[data-session-only]')).toBeNull();
        expect(advertisement).toHaveBeenCalledOnce();
        expect(suggestedFollows).not.toHaveBeenCalled();
        expect(suggestedChannels).not.toHaveBeenCalled();
        expect(calendar).not.toHaveBeenCalled();
    });

    test('keeps only the advertisement on discover routes once the visitor is known to be signed out', () => {
        sidebarState.viewportWidth = 1280;
        sidebarState.segments = ['(discover)'];

        const { container } = render(
            <ContentSegmentsProvider>
                <DefaultRightSidebarRecommendations />
            </ContentSegmentsProvider>,
        );

        expect(sectionTitles(container)).toEqual(['Advertisement']);
        expect(calendar).not.toHaveBeenCalled();
    });

    test.each([390, 820, 1023])('does not mount request-heavy content at %ipx', (width) => {
        sidebarState.viewportWidth = width;
        sidebarState.isLogin = true;

        const { container } = render(
            <ContentSegmentsProvider>
                <DefaultRightSidebarRecommendations />
            </ContentSegmentsProvider>,
        );

        expect(advertisement).not.toHaveBeenCalled();
        expect(calendar).not.toHaveBeenCalled();
        expect(suggestedChannels).not.toHaveBeenCalled();
        expect(suggestedFollows).not.toHaveBeenCalled();
        // The aside is hidden below 1024px, so dropping the slot entirely is invisible.
        expect(sectionTitles(container)).toEqual(['Advertisement']);
    });
});

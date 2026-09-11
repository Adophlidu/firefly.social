/// @vitest-environment jsdom

import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, test, vi } from 'vitest';

import { SignedInSlot } from '#/components/SignedInSlot.js';

const { sessionState } = vi.hoisted(() => ({
    sessionState: { profilesReady: true },
}));

vi.mock('#/hooks/usePersistedProfilesReady.js', () => ({
    usePersistedProfilesReady: () => sessionState.profilesReady,
}));

afterEach(() => {
    cleanup();
    sessionState.profilesReady = true;
});

describe('SignedInSlot', () => {
    test('renders the children once the session is known', () => {
        render(
            <SignedInSlot signedIn placeholder={<span>placeholder</span>}>
                <span>content</span>
            </SignedInSlot>,
        );

        expect(screen.getByText('content')).toBeTruthy();
        expect(screen.queryByText('placeholder')).toBeNull();
        expect(document.querySelector('[data-session-only]')).toBeNull();
    });

    test('reserves the space with a transparent, hint-gated wrapper before rehydration', () => {
        sessionState.profilesReady = false;

        render(
            <SignedInSlot signedIn placeholder={<span>placeholder</span>}>
                <span>content</span>
            </SignedInSlot>,
        );

        const wrapper = document.querySelector('[data-session-only]');
        expect(wrapper).toBeTruthy();
        expect(wrapper?.className).toBe('contents');
        expect(screen.getByText('placeholder')).toBeTruthy();
        expect(screen.queryByText('content')).toBeNull();
    });

    test('falls back to the children when no placeholder is given', () => {
        sessionState.profilesReady = false;

        render(
            <SignedInSlot signedIn={false}>
                <span>content</span>
            </SignedInSlot>,
        );

        expect(document.querySelector('[data-session-only]')).toBeTruthy();
        expect(screen.getByText('content')).toBeTruthy();
    });

    test('renders nothing for a rehydrated, signed-out visitor', () => {
        const { container } = render(
            <SignedInSlot signedIn={false} placeholder={<span>placeholder</span>}>
                <span>content</span>
            </SignedInSlot>,
        );

        expect(container.innerHTML).toBe('');
    });
});

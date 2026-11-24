/// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { AnchorLink, PassthroughComponent } from '@tests/fixtures/components.js';

import { ActivationGuideCard } from '#/components/ActivationGuide/ActivationGuideCard.js';
import { seedActivationGuide } from '#/helpers/activationGuide.js';

const { flagState, session, spies } = vi.hoisted(() => ({
    flagState: { activationGuide: true },
    session: { profileId: undefined as string | undefined },
    spies: { expose: vi.fn(), dismiss: vi.fn() },
}));

vi.mock('#/constants/featureFlags.js', () => ({ FEATURE_FLAGS: flagState }));
vi.mock('#/components/Link.js', () => ({ Link: AnchorLink }));
vi.mock('#/providers/telemetry/captureActivationGuideEvent.js', () => ({
    captureActivationGuideDismiss: spies.dismiss,
    captureActivationGuideExpose: spies.expose,
}));
vi.mock('#/store/useProfileStore/useFireflyProfileStore.js', () => ({
    useFireflyProfileStore: { use: { currentProfileSession: () => (session.profileId ? session : undefined) } },
}));
// tippy has no layout in jsdom; the close button keeps its real click path underneath.
vi.mock('@dimensiondev/ui/Tooltip', () => ({ Tooltip: PassthroughComponent }));

function renderCard() {
    return render(createElement(ActivationGuideCard));
}

beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    flagState.activationGuide = true;
    session.profileId = 'acct-1';
    spies.expose.mockReset();
    spies.dismiss.mockReset();
});

afterEach(() => {
    cleanup();
    localStorage.clear();
    sessionStorage.clear();
});

describe('ActivationGuideCard', () => {
    test('renders the checklist for an account this browser signed up', () => {
        seedActivationGuide('acct-1');

        renderCard();

        expect(screen.getByText('Join the conversation')).not.toBeNull();
        expect(spies.expose).toHaveBeenCalledTimes(1);
    });

    test('renders nothing while the guide is switched off, even for a seeded account', () => {
        seedActivationGuide('acct-1');
        flagState.activationGuide = false;

        const { container } = renderCard();

        expect(container.firstChild).toBeNull();
        expect(spies.expose).not.toHaveBeenCalled();
    });

    test('never renders again once the visitor dismisses it', () => {
        seedActivationGuide('acct-1');
        const dismissed = renderCard();

        fireEvent.click(screen.getByRole('button', { name: 'Dismiss' }));
        expect(dismissed.container.firstChild).toBeNull();
        expect(spies.dismiss).toHaveBeenCalledWith(false, false);

        // a later page load on the same browser: the card stays gone
        cleanup();
        const reloaded = renderCard();
        expect(reloaded.container.firstChild).toBeNull();
        expect(spies.expose).toHaveBeenCalledTimes(1);
    });
});

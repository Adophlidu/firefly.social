import { STATUS } from '@dimensiondev/enums';
import { isValidElement, Suspense } from 'react';
import { beforeEach, describe, expect, test, vi } from 'vitest';

const { envState, flagState, notFound } = vi.hoisted(() => ({
    envState: { NEXT_PUBLIC_DM: 'disabled' },
    flagState: { messages: false },
    notFound: vi.fn(() => {
        throw new Error('NEXT_NOT_FOUND');
    }),
}));

vi.mock('@dimensiondev/envs/web', () => ({ envs: { external: envState } }));
vi.mock('#/constants/featureFlags.js', () => ({ FEATURE_FLAGS: flagState }));
vi.mock('next/navigation.js', () => ({ notFound }));
vi.mock('@dimensiondev/ui/Loading', () => ({ Loading: () => null }));
vi.mock('#/components/DmEmbed.js', () => ({ DmEmbed: () => null }));
vi.mock('#/components/DirectMessages/DirectMessages.js', () => ({ DirectMessages: () => null }));

import Page from '#/app/[locale]/(normal)/messages/page.js';
import { DirectMessages } from '#/components/DirectMessages/DirectMessages.js';
import { DmEmbed } from '#/components/DmEmbed.js';

beforeEach(() => {
    vi.clearAllMocks();
    envState.NEXT_PUBLIC_DM = STATUS.Disabled;
    flagState.messages = false;
});

/** The rendered child of the page's root element, whatever that root turns out to be. */
function childOf(element: ReturnType<typeof Page>) {
    if (!isValidElement<{ children?: unknown }>(element)) throw new Error('the page rendered no element');
    const child = element.props.children;
    if (!isValidElement(child)) throw new Error('the page rendered no child element');
    return child;
}

describe('messages page', () => {
    test('404s while neither implementation is enabled', () => {
        expect(() => Page()).toThrow('NEXT_NOT_FOUND');
        expect(notFound).toHaveBeenCalled();
    });

    test('renders the legacy implementation behind its own flag', () => {
        flagState.messages = true;

        const page = Page();
        expect(childOf(page).type).toBe(DirectMessages);
    });

    // `cacheComponents` fails the build when a client component reads useSearchParams outside a
    // Suspense boundary — and the deploy that first enables NEXT_PUBLIC_DM is the one that would
    // prerender this route, so a missing boundary breaks the flag flip rather than a later page.
    test.each([
        ['the DM iframe', STATUS.Enabled, () => DmEmbed],
        ['the legacy implementation', STATUS.Disabled, () => DirectMessages],
    ])('suspends %s, which reads the URL search params', (_label, dm, expected) => {
        envState.NEXT_PUBLIC_DM = dm;
        flagState.messages = true;

        const page = Page();
        expect(isValidElement(page) && page.type).toBe(Suspense);
        expect(childOf(page).type).toBe(expected());
    });
});

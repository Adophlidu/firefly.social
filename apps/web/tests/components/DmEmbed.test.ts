/// @vitest-environment jsdom

import { cleanup, render, screen } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, describe, expect, test, vi } from 'vitest';

const { invalidateDmCounters, searchState } = vi.hoisted(() => ({
    invalidateDmCounters: vi.fn(),
    searchState: { search: '' },
}));

vi.mock('next/navigation.js', () => ({
    useSearchParams: () => new URLSearchParams(searchState.search),
}));
vi.mock('#/hooks/useDmSession.js', () => ({ invalidateDmCounters }));

import { DmEmbed } from '#/components/DmEmbed.js';

function renderEmbed(search: string) {
    searchState.search = search;
    const result = render(createElement(DmEmbed));
    return { frame: screen.getByTitle('Firefly Messages'), ...result };
}

afterEach(() => {
    cleanup();
    searchState.search = '';
    invalidateDmCounters.mockReset();
});

describe('DmEmbed', () => {
    test('renders the iframe with the composed src', () => {
        expect(renderEmbed('channel=abc').frame.getAttribute('src')).toBe('/dm-iframe?channel=abc');
    });

    test('renders the plain rewrite when the page carries no deep link', () => {
        expect(renderEmbed('').frame.getAttribute('src')).toBe('/dm-iframe');
    });

    test('forwards the inbox tab, so legacy /messages?tab= links keep working', () => {
        expect(renderEmbed('tab=requests').frame.getAttribute('src')).toBe('/dm-iframe?tab=requests');
    });

    // Reads happen in the iframe's own query client; without this the sidebar badge keeps the
    // pre-visit count until its next poll, up to five minutes later.
    test('refreshes the sidebar badge when the page goes away', () => {
        const { unmount } = renderEmbed('');
        expect(invalidateDmCounters).not.toHaveBeenCalled();

        unmount();
        expect(invalidateDmCounters).toHaveBeenCalledOnce();
    });
});

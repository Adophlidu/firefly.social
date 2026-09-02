/// @vitest-environment jsdom

import { cleanup, render, screen } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, describe, expect, test, vi } from 'vitest';

const { searchState } = vi.hoisted(() => ({ searchState: { search: '' } }));

vi.mock('next/navigation.js', () => ({
    useSearchParams: () => new URLSearchParams(searchState.search),
}));

import { DmEmbed, resolveDmIframeSrc } from '#/components/DmEmbed.js';

function renderEmbed(search: string) {
    searchState.search = search;
    render(createElement(DmEmbed));
    return screen.getByTitle('Firefly Messages');
}

afterEach(() => {
    cleanup();
    searchState.search = '';
});

describe('resolveDmIframeSrc', () => {
    test('points at the slash-less rewrite path, so no 308 precedes the iframe load', () => {
        expect(resolveDmIframeSrc(new URLSearchParams(''))).toBe('/dm-iframe');
    });

    test('forwards the channel and target deep links', () => {
        expect(resolveDmIframeSrc(new URLSearchParams('channel=abc&to=0x01'))).toBe('/dm-iframe?channel=abc&to=0x01');
    });

    test('drops blank values and parameters that belong to the host', () => {
        expect(resolveDmIframeSrc(new URLSearchParams('channel=%20%20&to=0x01&source=lens'))).toBe(
            '/dm-iframe?to=0x01',
        );
    });

    test('escapes a value so it cannot rewrite the iframe path', () => {
        expect(resolveDmIframeSrc(new URLSearchParams('to=0x01%26panel%3D1'))).toBe('/dm-iframe?to=0x01%26panel%3D1');
    });
});

describe('DmEmbed', () => {
    test('renders the iframe with the composed src', () => {
        expect(renderEmbed('channel=abc').getAttribute('src')).toBe('/dm-iframe?channel=abc');
    });

    test('renders the plain rewrite when the page carries no deep link', () => {
        expect(renderEmbed('').getAttribute('src')).toBe('/dm-iframe');
    });
});

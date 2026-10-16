/// @vitest-environment jsdom

import { cleanup, render } from '@testing-library/react';
import { createElement, type HTMLProps } from 'react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

const { pathname } = vi.hoisted(() => ({ pathname: { value: '/' } }));

vi.mock('@bprogress/next', () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock('@dimensiondev/assets/search.svg', () => ({ default: () => createElement('svg') }));
vi.mock('@dimensiondev/hooks/useOnClickOutside', () => ({ useOnClickOutside: vi.fn() }));
vi.mock('@dimensiondev/ui/BackButton', () => ({ BackButton: () => createElement('button') }));
vi.mock('@dimensiondev/ui/SearchInput', () => ({
    SearchInput: ({ className }: HTMLProps<HTMLInputElement>) =>
        createElement('input', { className, 'data-testid': 'search-input', readOnly: true }),
}));
vi.mock('@dimensiondev/web3/utils/isValidAddress', () => ({ isValidAddressEthereum: () => false }));
vi.mock('@tanstack/react-query', () => ({ skipToken: Symbol('skipToken'), useQuery: () => ({ data: undefined }) }));
vi.mock('next/navigation.js', () => ({ usePathname: () => pathname.value }));
vi.mock('#/components/Search/SearchRecommendation.js', () => ({ SearchRecommendation: () => null }));
vi.mock('#/hooks/useComeback.js', () => ({ useComeBack: () => vi.fn() }));
vi.mock('#/providers/firefly/Wallet.js', () => ({ fireflyWalletProvider: { detectAddress: vi.fn() } }));
vi.mock('#/store/useSearchHistoryStore.js', () => ({ useSearchHistoryStateStore: () => ({ addRecord: vi.fn() }) }));
vi.mock('#/store/useSearchStore.js', () => ({
    useSearchStateStore: () => ({ searchKeyword: '', searchType: undefined, updateState: vi.fn() }),
}));

import { AsideSearchBar, HeaderSearchBar, SearchBar } from '#/components/Search/SearchBar.js';
import {
    SEARCH_BAR_FIELD_CLASS_NAME,
    SEARCH_BAR_INPUT_CLASS_NAME,
    SEARCH_BAR_SLOT_CLASS_NAMES,
    SearchBarSkeleton,
    type SearchBarSlot,
} from '#/components/Search/SearchBarSkeleton.js';

function classesOf(element: Element | null | undefined) {
    return new Set((element?.className ?? '').split(' ').filter(Boolean));
}

function renderSkeleton(slot: SearchBarSlot) {
    const { container, unmount } = render(createElement(SearchBarSkeleton, { slot }));
    const wrapper = container.firstElementChild;
    const result = {
        wrapper,
        field: wrapper?.firstElementChild,
        spacer: wrapper?.firstElementChild?.firstElementChild,
    };
    unmount();
    return result;
}

function renderBar(slot: SearchBarSlot) {
    const { container, unmount } = render(createElement(SearchBar, { slot }));
    const wrapper = container.firstElementChild;
    const result = {
        wrapper,
        field: container.querySelector('[data-testid="search-input"]')?.closest('div'),
        input: container.querySelector('[data-testid="search-input"]'),
    };
    unmount();
    return result;
}

describe('SearchBarSkeleton', () => {
    beforeEach(() => {
        pathname.value = '/';
    });

    afterEach(cleanup);

    test('reserves the same outer box as the rendered bar in the secondary slot', () => {
        const bar = renderBar('secondary');
        const skeleton = renderSkeleton('secondary');

        expect(bar.wrapper?.className).toBe(SEARCH_BAR_SLOT_CLASS_NAMES.secondary);
        expect(skeleton.wrapper?.className).toBe(bar.wrapper?.className);
    });

    test('reserves the same outer box as the rendered bar in the header slot', () => {
        pathname.value = '/search';

        const bar = renderBar('header');
        const skeleton = renderSkeleton('header');

        expect(bar.wrapper?.className).toBe(SEARCH_BAR_SLOT_CLASS_NAMES.header);
        expect(skeleton.wrapper?.className).toBe(bar.wrapper?.className);
    });

    test('repeats the field and input geometry of the rendered bar', () => {
        const bar = renderBar('secondary');
        const skeleton = renderSkeleton('secondary');
        const geometry = SEARCH_BAR_FIELD_CLASS_NAME.split(' ');

        // The field height is border + input, so both have to carry the same border/padding classes
        // and the same input box; only the colors may differ.
        expect(geometry.every((name) => classesOf(bar.field).has(name))).toBe(true);
        expect(geometry.every((name) => classesOf(skeleton.field).has(name))).toBe(true);

        for (const name of SEARCH_BAR_INPUT_CLASS_NAME.split(' ')) {
            expect(classesOf(bar.input).has(name)).toBe(true);
            expect(classesOf(skeleton.spacer).has(name)).toBe(true);
        }
    });

    test('pulses so it reads as a placeholder', () => {
        expect(classesOf(renderSkeleton('header').field).has('animate-pulse')).toBe(true);
    });

    test('the header fallback only reserves height where the bar renders', () => {
        pathname.value = '/following';
        const { container, unmount } = render(createElement(HeaderSearchBar));
        expect(container.innerHTML).toBe('');
        unmount();

        pathname.value = '/explore';
        const explore = render(createElement(HeaderSearchBar));
        expect(explore.container.querySelector('input')).not.toBeNull();
        explore.unmount();
    });

    test('resolves the route the same way behind a locale prefix', () => {
        pathname.value = '/zh-Hans/search';

        const header = render(createElement(HeaderSearchBar));
        expect(header.container.querySelector('input')).not.toBeNull();
        header.unmount();

        const aside = render(createElement(AsideSearchBar));
        expect(aside.container.innerHTML).toBe('');
        aside.unmount();

        pathname.value = '/zh-Hans/following';

        const otherHeader = render(createElement(HeaderSearchBar));
        expect(otherHeader.container.innerHTML).toBe('');
        otherHeader.unmount();

        const otherAside = render(createElement(AsideSearchBar));
        expect(otherAside.container.querySelector('input')).not.toBeNull();
        otherAside.unmount();
    });

    test('the aside fallback is skipped on the routes where the bar renders nothing', () => {
        pathname.value = '/search';
        const search = render(createElement(AsideSearchBar));
        expect(search.container.innerHTML).toBe('');
        search.unmount();

        pathname.value = '/explore';
        const explore = render(createElement(AsideSearchBar));
        expect(explore.container.innerHTML).toBe('');
        explore.unmount();

        pathname.value = '/following';
        const following = render(createElement(AsideSearchBar));
        expect(following.container.querySelector('input')).not.toBeNull();
        following.unmount();
    });
});

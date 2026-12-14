// @vitest-environment jsdom

import { act, createElement } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { CardsCollectionCell } from '#/components/Cards/CardsCollectionCell.js';

import { itemFixture, offerFixture } from './fixtures.js';
import { mount } from './render.js';

vi.mock('#/components/Cards/icons/info.svg', () => ({ default: () => null }));
const mocks = vi.hoisted(() => ({ refreshBuybackOffers: vi.fn() }));
vi.mock('#/helpers/cards/refreshBuybackOffers.js', () => ({ refreshBuybackOffers: mocks.refreshBuybackOffers }));

let view: ReturnType<typeof mount> | undefined;

afterEach(() => {
    view?.unmount();
    view = undefined;
    vi.useRealTimers();
});

function acceptButton(container: HTMLElement) {
    return container.querySelector<HTMLButtonElement>('button[aria-label^="Accept buyback for"]');
}

describe('CardsCollectionCell', () => {
    it('shows the live offer with its Accept button and countdown', () => {
        const onAccept = vi.fn();
        const offer = offerFixture();
        view = mount(createElement(CardsCollectionCell, { item: itemFixture('109', offer), onAccept }));
        const text = view.container.textContent ?? '';

        expect(text).toContain('B-Tier');
        expect(text).toContain('PSA 10 Gem Mint 2001 Pokemon Japanese Expedition');
        // The rate is the instant price over the BBBV: $17 / $20.
        expect(text).toContain('85% Community Offer');
        expect(text).toContain('$20');
        expect(text).toContain('Instant Price');
        expect(text).toContain('$17');
        expect(text).toContain('Accept for $17');
        expect(text).toContain('Expires in: 21h:30m');

        const button = acceptButton(view.container);
        expect(button?.getAttribute('aria-label')).toBe('Accept buyback for $17');
        act(() => button?.click());
        expect(onAccept).toHaveBeenCalledWith(offer);
    });

    it('shrinks four-digit Instant Price / BBBV amounts so both fit beside the divider', () => {
        const offer = offerFixture({ buybackAmountInUsdt: '1434870000000000000000', buybackBaseValueInUsd: '168808' });
        view = mount(createElement(CardsCollectionCell, { item: itemFixture('102', offer), onAccept: vi.fn() }));

        const values = [...view.container.querySelectorAll<HTMLElement>('span.font-mono[title]')];
        expect(values.map((value) => value.textContent)).toEqual(['$1,434.87', '$1,688.08']);
        for (const value of values) {
            expect(value.className).toContain('text-[13px]');
            expect(value.className).toContain('truncate');
        }
    });

    it('keeps short amounts at the base size and the cell in its own stacking context', () => {
        view = mount(
            createElement(CardsCollectionCell, { item: itemFixture('109', offerFixture()), onAccept: vi.fn() }),
        );

        const values = [...view.container.querySelectorAll<HTMLElement>('span.font-mono[title]')];
        expect(values).toHaveLength(2);
        for (const value of values) expect(value.className).toContain('text-base');
        // The controls' z-10 must not climb over the sticky tab bars the list scrolls under.
        expect(view.container.querySelector('article')?.className).toContain('isolate');
    });

    it('shows only the BBBV pill without an offer', () => {
        view = mount(createElement(CardsCollectionCell, { item: itemFixture('7'), onAccept: vi.fn() }));
        const text = view.container.textContent ?? '';

        expect(text).toContain('BBBV $325');
        expect(text).not.toContain('Community Offer');
        expect(acceptButton(view.container)).toBeNull();
        expect(view.container.querySelector('button[aria-label="What is BBBV?"]')).not.toBeNull();
    });

    it('falls back to the BBBV pill for an expired offer', () => {
        const offer = offerFixture({ expiresAt: new Date(Date.now() - 1_000).toISOString() });
        view = mount(createElement(CardsCollectionCell, { item: itemFixture('109', offer), onAccept: vi.fn() }));

        expect(view.container.textContent).toContain('BBBV $20');
        expect(acceptButton(view.container)).toBeNull();
    });

    it('drops the offer when its countdown runs out on screen', () => {
        vi.useFakeTimers();
        const offer = offerFixture({ expiresAt: new Date(Date.now() + 45_000).toISOString() });
        view = mount(createElement(CardsCollectionCell, { item: itemFixture('109', offer), onAccept: vi.fn() }));
        expect(view.container.textContent).toContain('Expires in: 0h:01m');

        act(() => vi.advanceTimersByTime(30_000));
        expect(acceptButton(view.container)).not.toBeNull();
        act(() => vi.advanceTimersByTime(15_000));

        expect(acceptButton(view.container)).toBeNull();
        expect(view.container.textContent).toContain('BBBV $20');
        // The next (lower) price tier of the same offer only comes with a refetch.
        expect(mocks.refreshBuybackOffers).toHaveBeenCalledTimes(1);
    });

    it('shows the next tier of the same offer once the refetch brings it', () => {
        vi.useFakeTimers();
        const first = offerFixture({ expiresAt: new Date(Date.now() + 10_000).toISOString() });
        view = mount(createElement(CardsCollectionCell, { item: itemFixture('109', first), onAccept: vi.fn() }));
        act(() => vi.advanceTimersByTime(10_000));
        expect(acceptButton(view.container)).toBeNull();

        const next = offerFixture({
            expiresAt: new Date(Date.now() + 120_000).toISOString(),
            buybackAmountInUsdt: '16000000000000000000',
        });
        view.render(createElement(CardsCollectionCell, { item: itemFixture('109', next), onAccept: vi.fn() }));

        expect(acceptButton(view.container)).not.toBeNull();
        expect(view.container.textContent).toContain('Accept for $16');
    });

    it('disables Accept while another offer is accepted and opens the card on tap', () => {
        const onOpen = vi.fn();
        view = mount(
            createElement(CardsCollectionCell, {
                item: { ...itemFixture('109', offerFixture()), card: { ...itemFixture('109').card, name: null } },
                onAccept: vi.fn(),
                acceptDisabled: true,
                onOpen,
            }),
        );

        expect(acceptButton(view.container)?.disabled).toBe(true);
        const open = view.container.querySelector<HTMLButtonElement>('button[aria-label="Unknown card"]');
        act(() => open?.click());
        expect(onOpen).toHaveBeenCalledWith('109');
    });

    it('hides the community offer % when the BBBV is unknown', () => {
        const offer = offerFixture({ buybackBaseValueInUsd: undefined });
        const item = {
            ...itemFixture('109', offer),
            card: { ...itemFixture('109').card, buybackBaseValueInUsd: null },
        };
        view = mount(createElement(CardsCollectionCell, { item, onAccept: vi.fn() }));
        const text = view.container.textContent ?? '';

        expect(text).not.toContain('Community Offer');
        expect(text).toContain('Instant Price');
        expect(text).toContain('$--');
        expect(acceptButton(view.container)).not.toBeNull();
    });

    it('pulses the image and the name while the card detail loads', () => {
        const offer = offerFixture({ cardName: null, frontImageUrl: null });
        const item = { ...itemFixture('109', offer), card: { ...itemFixture('109').card, name: null } };
        view = mount(createElement(CardsCollectionCell, { item, detailLoading: true }));

        expect(view.container.querySelector('[data-testid="card-name-loading"]')).not.toBeNull();
        expect(view.container.textContent).not.toContain('Unknown card');
        expect(view.container.querySelector('.w-\\[140px\\]')?.className).toContain('animate-pulse');
    });
});

/// @vitest-environment jsdom

import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, test, vi } from 'vitest';

import { CollectionCardCell } from '#/components/Cards/shared/CollectionCardCell.js';
import { toCollectionCard } from '@dimensiondev/renaiss/buildCollectionItems';
import type { BuybackOffer, RenaissOwnedCard } from '@dimensiondev/renaiss/types';

vi.mock('@dimensiondev/ui/LoadingIcon', () => ({ LoadingIcon: () => <span role="status" /> }));

const { openCardViewerModal } = vi.hoisted(() => ({ openCardViewerModal: vi.fn() }));

vi.mock('#/controllers/openCardViewerModal.js', () => ({ openCardViewerModal }));
const { refreshBuybackOffers } = vi.hoisted(() => ({ refreshBuybackOffers: vi.fn() }));
vi.mock('#/helpers/cards/refreshBuybackOffers.js', () => ({ refreshBuybackOffers }));
vi.mock('#/components/Link.js', () => ({
    Link: ({ href, children, ...rest }: { href: string; children?: React.ReactNode }) => (
        <a href={href} {...rest}>
            {children}
        </a>
    ),
}));
vi.mock('#/esm/Image.js', () => ({
    // eslint-disable-next-line @next/next/no-img-element
    Image: ({ src, alt }: { src: string; alt: string }) => <img src={src} alt={alt} />,
}));
vi.mock('@dimensiondev/assets/info-outline.svg', () => ({ default: () => null }));
vi.mock('@dimensiondev/assets/magnifier.svg', () => ({ default: () => null }));
vi.mock('@dimensiondev/ui/Tooltip', () => ({
    Tooltip: ({ children }: { children: React.ReactNode }) => children,
}));

afterEach(cleanup);

const OWNED: RenaissOwnedCard = {
    tokenId: '42',
    name: '1st Edition #112 Feraligatr-Holo',
    setName: 'PSA 10 Gem Mint 2001 Pokemon Japanese Expedition',
    frontImageUrl: 'https://example.com/front.png',
    backImageUrl: 'https://example.com/back.png',
    buybackBaseValueInUsd: '32500',
};

const OFFER: BuybackOffer = {
    packId: 'pack-uuid',
    vendingMachineAddress: '0xmachine',
    buybackAuthorization: { buybackIds: ['1'], token: '0xtoken', amount: '17000000000000000000' },
    buybackAmountInUsdt: '17000000000000000000',
    buybackBaseValueInUsd: '2000',
    expiresAt: new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString(),
    tokenId: '7',
    cardName: 'Pikachu',
    setName: 'Summer Set',
    cardNumber: '1',
    tier: 'S',
    frontImageUrl: 'https://example.com/pikachu.png',
};

describe('toCollectionCard', () => {
    test('maps an owned card', () => {
        expect(toCollectionCard(OWNED)).toMatchObject({
            tokenId: '42',
            name: OWNED.name,
            buybackBaseValueInUsd: '32500',
        });
    });

    test('maps an offer', () => {
        expect(toCollectionCard(OFFER)).toMatchObject({
            tokenId: '7',
            name: 'Pikachu',
            setName: 'Summer Set',
            buybackBaseValueInUsd: '2000',
            tier: 'S',
        });
    });
});

describe('CollectionCardCell', () => {
    test('a card without an offer shows the BBBV pill and links to the card detail', () => {
        const { container } = render(<CollectionCardCell card={toCollectionCard(OWNED)} />);
        expect(container.textContent).toContain('BBBV $325');
        expect(container.textContent).not.toContain('Community Offer');
        expect(screen.getByRole('link', { name: OWNED.name! }).getAttribute('href')).toBe('/cards/card/42');
    });

    test('the zoom button opens the card viewer with the front image first', () => {
        render(<CollectionCardCell card={toCollectionCard(OWNED)} />);
        fireEvent.click(screen.getByRole('button', { name: `Preview ${OWNED.name}` }));
        expect(openCardViewerModal).toHaveBeenCalledWith({
            images: [
                { src: OWNED.frontImageUrl, alt: `Front of ${OWNED.name}` },
                { src: OWNED.backImageUrl, alt: `Back of ${OWNED.name}` },
            ],
            index: 0,
            title: OWNED.name,
        });
    });

    test('an offer shows the community offer, instant price and accept button', () => {
        const onAccept = vi.fn();
        const { container } = render(
            <CollectionCardCell card={toCollectionCard(OFFER)} offer={OFFER} onAccept={onAccept} />,
        );
        expect(container.textContent).toContain('85% Community Offer');
        expect(container.textContent).toContain('$17');
        expect(container.textContent).toContain('$20');
        expect(container.textContent).toContain('Expires in: 2h:00m');

        fireEvent.click(screen.getByRole('button', { name: 'Accept buyback for $17' }));
        expect(onAccept).toHaveBeenCalledWith(OFFER);
    });

    test('a sale in progress keeps the Accept button and its spinner shown without a hover', () => {
        const { container } = render(
            <CollectionCardCell card={toCollectionCard(OFFER)} offer={OFFER} onAccept={vi.fn()} accepting />,
        );

        const button = screen.getByRole('button', { name: 'Accept buyback for $17' });
        const controls = button.parentElement;
        expect(controls?.className).toContain('md:flex');
        expect(controls?.className).not.toContain('md:hidden');
        expect(container.firstElementChild?.getAttribute('data-highlighted')).toBe('true');
        // The info bar it replaces is hidden on desktop regardless of the pointer.
        expect(container.querySelector('.md\\:hidden.rounded-lg')).not.toBeNull();
    });

    test('a disabled Accept ignores clicks', () => {
        const onAccept = vi.fn();
        render(<CollectionCardCell card={toCollectionCard(OFFER)} offer={OFFER} onAccept={onAccept} acceptDisabled />);

        const button = screen.getByRole('button', { name: 'Accept buyback for $17' });
        expect(button.hasAttribute('disabled')).toBe(true);
        fireEvent.click(button);
        expect(onAccept).not.toHaveBeenCalled();
    });

    test('a tier that runs out on screen hides the offer and asks for the next tier', () => {
        vi.useFakeTimers();
        try {
            const soon = { ...OFFER, expiresAt: new Date(Date.now() + 45_000).toISOString() };
            const { rerender } = render(
                <CollectionCardCell card={toCollectionCard(soon)} offer={soon} onAccept={vi.fn()} />,
            );
            expect(screen.queryByRole('button', { name: /Accept buyback/ })).not.toBeNull();

            // The countdown ticks every 30 s, so the tier is noticed on the tick after its end.
            act(() => vi.advanceTimersByTime(60_000));
            expect(screen.queryByRole('button', { name: /Accept buyback/ })).toBeNull();
            expect(refreshBuybackOffers).toHaveBeenCalledTimes(1);

            // The refetched next tier of the same offer shows again.
            const next = { ...OFFER, expiresAt: new Date(Date.now() + 120_000).toISOString() };
            rerender(<CollectionCardCell card={toCollectionCard(next)} offer={next} onAccept={vi.fn()} />);
            expect(screen.queryByRole('button', { name: /Accept buyback/ })).not.toBeNull();
        } finally {
            vi.useRealTimers();
        }
    });

    test('an expired offer falls back to a plain card', () => {
        const expired = { ...OFFER, expiresAt: new Date(Date.now() - 1000).toISOString() };
        const { container } = render(
            <CollectionCardCell card={toCollectionCard(expired)} offer={expired} onAccept={vi.fn()} />,
        );
        expect(container.textContent).not.toContain('Community Offer');
        expect(screen.queryByRole('button', { name: /Accept buyback/ })).toBeNull();
        expect(container.textContent).toContain('BBBV $20');
    });

    test('an offer without a BBBV hides the community offer % instead of guessing it', () => {
        const v2 = { ...OFFER, buybackBaseValueInUsd: undefined };
        const { container } = render(<CollectionCardCell card={toCollectionCard(v2)} offer={v2} onAccept={vi.fn()} />);
        expect(container.textContent).not.toContain('Community Offer');
        expect(container.textContent).toContain('Instant Price');
        expect(container.textContent).toContain('$17');
        expect(container.textContent).toContain('$--');
    });

    test('pulses the image and the name while the card detail loads', () => {
        const v2: BuybackOffer = { ...OFFER, cardName: null, setName: null, frontImageUrl: null };
        const { container, rerender } = render(
            <CollectionCardCell card={toCollectionCard(v2)} offer={v2} detailLoading />,
        );
        expect(screen.getByTestId('card-name-loading')).toBeTruthy();
        expect(container.textContent).not.toContain('Unknown card');
        expect(container.querySelector('.aspect-square.w-full')?.className).toContain('animate-pulse');

        rerender(<CollectionCardCell card={toCollectionCard(v2)} offer={v2} />);
        expect(screen.queryByTestId('card-name-loading')).toBeNull();
        expect(container.textContent).toContain('Unknown card');
        expect(container.querySelector('.aspect-square.w-full')?.className).not.toContain('animate-pulse');
    });
});

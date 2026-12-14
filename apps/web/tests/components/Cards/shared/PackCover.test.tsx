/// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, test, vi } from 'vitest';

import { PackCover } from '#/components/Cards/shared/PackCover.js';
import type { CardPack } from '@dimensiondev/renaiss/types';

vi.mock('#/esm/Image.js', () => ({
    Image: ({ src, alt, onError }: { src: string; alt: string; onError?: () => void }) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt={alt} onError={onError} />
    ),
}));

const HOST = 'https://cdn.test';
const RENDER = 'https://www.renaiss.xyz/pack-renders/pokemon-28-393661aed5.webp';

function pack(key: string, extra: Partial<CardPack> = {}): CardPack {
    return {
        id: key,
        slug: key,
        name: `Pack ${key}`,
        packType: 'v3',
        stage: 'active',
        description: '',
        author: 'Renaiss',
        priceInUsdt: '28000000000000000000',
        expectedValueInUsd: '3100',
        featuredCardFmvInUsd: null,
        packBannerVideoUrl: `${HOST}/packs/${key}/bg.mp4`,
        gachaMachineVideoUrl: `${HOST}/packs/${key}/gacha.webp`,
        gachaRippingPackAnimationVideoUrl: null,
        onChainPackId: '0x0',
        vendingMachineAddress: '0x0',
        ...extra,
    };
}

afterEach(cleanup);

function sources(container: HTMLElement) {
    return [...container.querySelectorAll('img')].map((image) => image.getAttribute('src'));
}

describe('PackCover', () => {
    test('a listed pack shows the optimised render over the static background', () => {
        const { container } = render(<PackCover pack={pack('pokemon-28')} />);

        expect(sources(container)).toEqual([`${HOST}/packs/pokemon-28/bg.jpg`, RENDER]);
        expect(screen.getByAltText('Pack pokemon-28').getAttribute('src')).toBe(RENDER);
        expect(container.querySelector('video')).toBeNull();
    });

    test('an unlisted pack shows the pack image of its media folder', () => {
        const { container } = render(<PackCover pack={pack('adventure')} />);

        expect(sources(container)).toEqual([
            `${HOST}/packs/adventure/bg.jpg`,
            `${HOST}/packs/adventure/pack%20rotate.gif`,
        ]);
    });

    test('tries the next candidate when one fails, and the machine media when all fail', () => {
        const { container } = render(<PackCover pack={pack('pokemon-28')} />);
        const image = () => screen.getByAltText('Pack pokemon-28');

        fireEvent.error(image());
        expect(image().getAttribute('src')).toBe(`${HOST}/packs/pokemon-28/pack%20rotate.gif`);

        fireEvent.error(image());
        expect(image().getAttribute('src')).toBe(`${HOST}/packs/pokemon-28/pack.gif`);

        fireEvent.error(image());
        expect(sources(container)).toEqual([`${HOST}/packs/pokemon-28/gacha.webp`]);
    });

    test('keeps the dark placeholder when there is no still background', () => {
        const { container } = render(
            <PackCover
                pack={pack('pokemon-28', {
                    packBannerVideoUrl: `${HOST}/packs/pokemon-28/bg_v3-1a2b.mp4`,
                    gachaMachineVideoUrl: `${HOST}/packs/pokemon-28/gacha.mp4`,
                })}
            />,
        );

        expect(sources(container)).toEqual([RENDER]);
    });
});

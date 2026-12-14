/// @vitest-environment jsdom

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, test, vi } from 'vitest';

import { LiveGachaSection } from '#/components/Cards/Home/LiveGachaSection.js';
import type { CardPack } from '@dimensiondev/renaiss/types';

const { getCardPacks, getCardPack, getCardPackContents } = vi.hoisted(() => ({
    getCardPacks: vi.fn(),
    getCardPack: vi.fn(),
    getCardPackContents: vi.fn(),
}));

vi.mock('#/providers/firefly/cards/getCardPacks.js', () => ({ getCardPacks }));
vi.mock('#/providers/firefly/cards/getCardPack.js', () => ({ getCardPack }));
vi.mock('#/providers/firefly/cards/getCardPackContents.js', () => ({ getCardPackContents }));
vi.mock('#/providers/telemetry/captureCardsEvent.js', () => ({ captureCardsEvent: vi.fn() }));
vi.mock('@dimensiondev/envs/web', () => ({ envs: { external: { NEXT_PUBLIC_RENAISS_NETWORK: 'testnet' } } }));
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
vi.mock('@dimensiondev/assets/arrow-left.svg', () => ({ default: () => null }));
vi.mock('@dimensiondev/assets/arrow-right.svg', () => ({ default: () => null }));
vi.mock('@dimensiondev/assets/comeback.svg', () => ({ default: () => null }));
vi.mock('@dimensiondev/ui/Tooltip', () => ({
    Tooltip: ({ children }: { children: React.ReactNode }) => children,
}));

function makePack(name: string, priceInUsdt: string, stage = 'active'): CardPack {
    return {
        id: name,
        slug: name.toLowerCase().replace(/\s+/g, '-'),
        name,
        packType: 'v3',
        stage,
        description: '',
        author: '',
        priceInUsdt,
        expectedValueInUsd: '3100',
        featuredCardFmvInUsd: '58100',
        packBannerVideoUrl: null,
        gachaMachineVideoUrl: null,
        gachaRippingPackAnimationVideoUrl: null,
        onChainPackId: '0x0',
        vendingMachineAddress: '0x0',
    };
}

function renderSection() {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    return render(
        <QueryClientProvider client={client}>
            <LiveGachaSection />
        </QueryClientProvider>,
    );
}

beforeAll(() => {
    class IntersectionObserverStub {
        observe() {}
        disconnect() {}
        unobserve() {}
    }
    vi.stubGlobal('IntersectionObserver', IntersectionObserverStub);
});

beforeEach(() => {
    getCardPack.mockResolvedValue({
        cardPack: { tiers: [], buybackConfig: [{ buybackPercentage: 90, buybackExpiredInSeconds: 3600 }] },
    });
    getCardPackContents.mockResolvedValue({ cards: [], items: [] });
});

afterEach(() => {
    cleanup();
    vi.clearAllMocks();
});

describe('LiveGachaSection', () => {
    test('shows the skeleton while loading', () => {
        getCardPacks.mockReturnValue(new Promise(() => {}));
        renderSection();
        expect(screen.getByTestId('live-gacha-loading')).toBeTruthy();
    });

    test('sorts packs by price ascending (big-number safe) and drops archived packs', async () => {
        getCardPacks.mockResolvedValue({
            cardPacks: [
                makePack('Pack Hundred', '100000000000000000000'),
                makePack('Pack Twenty Eight', '28000000000000000000'),
                makePack('Pack Archived', '1000000000000000000', 'archived'),
                makePack('Pack Forty Eight', '48000000000000000000'),
            ],
            pagination: { total: 4, limit: 20, offset: 0, hasMore: false },
        });
        renderSection();

        await waitFor(() => expect(screen.getAllByRole('link')).toHaveLength(3));
        const names = screen.getAllByRole('link').map((link) => link.getAttribute('href'));
        expect(names).toEqual([
            '/cards/pack/pack-twenty-eight',
            '/cards/pack/pack-forty-eight',
            '/cards/pack/pack-hundred',
        ]);
        expect(getCardPacks).toHaveBeenCalledWith({ stage: 'active', limit: 20 });
        expect(screen.getAllByRole('link')[0].textContent).toContain('$28');
        expect(screen.getAllByRole('link')[0].textContent).toContain('EV $31');
        expect(screen.getAllByRole('link')[0].textContent).toContain('$581');
        // The list has no buyback config: the rate arrives with the pack detail.
        await waitFor(() => expect(screen.getAllByRole('link')[0].textContent).toContain('90%'));
    });

    test('shows the empty state without live packs', async () => {
        getCardPacks.mockResolvedValue({
            cardPacks: [],
            pagination: { total: 0, limit: 20, offset: 0, hasMore: false },
        });
        renderSection();
        expect(await screen.findByText('No live gacha right now')).toBeTruthy();
    });

    test('shows the error state and retries', async () => {
        getCardPacks.mockRejectedValueOnce(new Error('boom'));
        renderSection();
        const retry = await screen.findByRole('button', { name: 'Retry' });

        getCardPacks.mockResolvedValue({
            cardPacks: [makePack('Pack One', '1000000000000000000')],
            pagination: { total: 1, limit: 20, offset: 0, hasMore: false },
        });
        fireEvent.click(retry);

        await waitFor(() => expect(screen.getAllByRole('link')).toHaveLength(1));
        expect(getCardPacks).toHaveBeenCalledTimes(2);
    });
});

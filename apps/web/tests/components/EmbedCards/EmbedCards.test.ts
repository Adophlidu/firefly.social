// @vitest-environment jsdom

import { NetworkType, Source } from '@dimensiondev/enums';
import type { FireflyProfile } from '@dimensiondev/types/firefly';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, cleanup, fireEvent, render, waitFor } from '@testing-library/react';
import { NullComponent } from '@tests/fixtures/components.js';
import { createElement, type ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import type { DetectedAddress } from '#/providers/types/Firefly.js';
import type { Post } from '#/providers/types/SocialMedia.js';

interface Deferred<T> {
    promise: Promise<T>;
    resolve: (value: T) => void;
    reject: (reason?: unknown) => void;
}

function createDeferred<T>(): Deferred<T> {
    let resolve!: (value: T) => void;
    let reject!: (reason?: unknown) => void;
    const promise = new Promise<T>((res, rej) => {
        resolve = res;
        reject = rej;
    });
    return { promise, resolve, reject };
}

const mocks = vi.hoisted(() => ({
    detectAddress: vi.fn(),
    searchToken: vi.fn(),
    getAllPlatformProfileByIdentity: vi.fn(),
    fetchAddressByEnsName: vi.fn(),
    walletSecurity: vi.fn(() => Promise.resolve(undefined)),
    singleCoin: vi.fn(() => Promise.resolve(null)),
    coinTrending: vi.fn(() => Promise.resolve(null)),
    tokenPriceStats: vi.fn(() => Promise.resolve({ prices: [] })),
    tokenSecurity: vi.fn(() => Promise.resolve(undefined)),
    okxSupportedChains: [] as unknown[],
    resolveOembedUrl: vi.fn(() => undefined),
}));

vi.mock('#/providers/firefly/Session.js', () => ({
    FireflySession: class {},
    FireflySessionPayload: {},
    FireflySessionSignature: {},
}));
vi.mock('#/providers/firefly/Wallet.js', () => ({
    fireflyWalletProvider: { detectAddress: mocks.detectAddress },
}));
vi.mock('#/providers/firefly/worker/searchToken.js', () => ({
    searchToken: mocks.searchToken,
}));
vi.mock('#/providers/firefly/endpoint/getAllPlatformProfileByIdentity.js', () => ({
    getAllPlatformProfileByIdentity: mocks.getAllPlatformProfileByIdentity,
}));
vi.mock('#/services/fetchAddressByEnsName.js', () => ({
    fetchAddressByEnsName: mocks.fetchAddressByEnsName,
    resolveEnsNameSource: () => 'eth',
}));
vi.mock('#/hooks/useWalletRisk.js', () => ({
    useWalletSecurity: () => ({ data: undefined, isPending: false }),
}));
vi.mock('#/hooks/useIsDarkMode.js', () => ({
    useIsDarkMode: () => false,
}));
vi.mock('#/hooks/useFireflyIdentity.js', () => ({
    useFireflyIdentity: (source: Source, id: string) => ({ source, id }),
}));
vi.mock('#/helpers/resolveOembedUrl.js', () => ({
    resolveOembedUrl: mocks.resolveOembedUrl,
}));
vi.mock('#/helpers/getProfileUrl.js', () => ({
    getProfileUrl: ({ profileId }: { profileId: string }) => `/profile/${profileId}`,
}));
vi.mock('#/helpers/getStampAvatarByProfileId.js', () => ({
    getStampAvatarByProfileId: () => 'https://example.com/avatar.png',
}));
vi.mock('#/helpers/resolveNetworkIcon.js', () => ({
    resolveNetworkIcon: () => null,
}));
vi.mock('#/helpers/getFireflyProfileHandle.js', () => ({
    getFireflyProfileHandle: () => 'handle',
}));
vi.mock('#/esm/Link.js', () => ({
    Link: ({ children, href, className }: { children?: ReactNode; href: string; className?: string }) =>
        createElement('a', { href, className }, children),
}));
vi.mock('#/components/Link.js', () => ({
    Link: ({ children, href, className }: { children?: ReactNode; href: string; className?: string }) =>
        createElement('a', { href, className }, children),
}));
vi.mock('#/components/Image.js', () => ({ Image: NullComponent }));
vi.mock('#/components/SocialSourceIcon.js', () => ({ SocialSourceIcon: NullComponent }));
vi.mock('#/components/Tips/AddressLink.js', () => ({ AddressLink: NullComponent }));
vi.mock('#/components/Tips/index.js', () => ({ Tips: NullComponent }));
vi.mock('#/components/EmbedCards/TokenSecurityBadge.js', () => ({ SecurityBadge: NullComponent }));
vi.mock('#/components/TokenProfile/SwapButton.js', () => ({ SwapButton: NullComponent }));
vi.mock('#/components/TokenProfile/useOkxSupportedChains.js', () => ({
    useOkxSupportedChains: () => ({ data: mocks.okxSupportedChains }),
}));
vi.mock('#/esm/dynamic.js', () => ({ dynamic: () => NullComponent }));
vi.mock('#/hooks/useSingleCoin.js', () => ({
    useSingleCoin: () => ({ data: undefined }),
}));
vi.mock('#/hooks/useCoinTrending.js', () => ({
    useCoinTrending: () => ({ data: undefined }),
}));
vi.mock('#/hooks/useCoinPriceStats.js', () => ({
    useCoinPrice24hStats: () => ({ priceStats: [], isPending: false, isUp: true }),
}));
vi.mock('#/hooks/useTokenSecurity.js', () => ({
    useTokenSecurity: () => ({ data: undefined }),
}));
vi.mock('@dimensiondev/ui/Avatar', () => ({ Avatar: NullComponent }));
vi.mock('@dimensiondev/ui/CopyTextButton', () => ({ CopyTextButton: NullComponent }));
vi.mock('@dimensiondev/ui/TokenIcon', () => ({ TokenIcon: NullComponent }));
vi.mock('@dimensiondev/ui/ClickableArea', () => ({
    ClickableArea: ({ children, className }: { children?: ReactNode; className?: string }) =>
        createElement('div', { 'data-testid': 'embed-indicators', className }, children),
}));
vi.mock('@dimensiondev/ui/Indicator', () => ({
    Indicator: ({ active, onClick }: { active?: boolean; onClick?: () => void }) =>
        createElement('button', {
            type: 'button',
            'data-testid': 'embed-indicator',
            'data-active': String(!!active),
            onClick,
        }),
}));
vi.mock('@dimensiondev/ui/post-links/TokenEmbedCard', () => ({
    TokenEmbedCard: ({ symbol, className }: { symbol: string; className?: string }) =>
        createElement('div', { 'data-testid': 'token-card', className }, symbol),
}));

import { EmbedCards } from '#/components/EmbedCards/index.js';

const EOA = '0x1111111111111111111111111111111111111111';
const ERC20 = '0x2222222222222222222222222222222222222222';
const NFT = '0x3333333333333333333333333333333333333333';
const DOMAIN_ADDR = '0x4444444444444444444444444444444444444444';

function createPost(content: string, source: Source = Source.Farcaster): Post {
    return {
        postId: 'post-1',
        publicationId: 'post-1',
        source,
        metadata: { content: { content } },
    } as unknown as Post;
}

function createWalletProfiles(address: string, primaryEns?: string): FireflyProfile[] {
    return [
        {
            identity: { source: Source.Wallet, id: address },
            displayName: primaryEns ?? address,
            __origin__: {
                address,
                blockchain: NetworkType.Ethereum,
                primary_ens: primaryEns,
                ens: primaryEns ? [primaryEns] : [],
            },
        } as unknown as FireflyProfile,
    ];
}

function createQueryClient(retry: boolean | number = false, retryDelay?: number) {
    return new QueryClient({
        defaultOptions: {
            queries: {
                retry,
                ...(retryDelay !== undefined ? { retryDelay } : {}),
                staleTime: 60_000,
                gcTime: 0,
            },
        },
    });
}

function renderWithClient(client: QueryClient, post: Post) {
    return render(createElement(QueryClientProvider, { client }, createElement(EmbedCards, { post })));
}

beforeEach(() => {
    vi.clearAllMocks();
});

afterEach(() => {
    cleanup();
});

describe('EmbedCards', () => {
    test('stays unmounted until both detectAddress and searchToken resolve, sharing cache', async () => {
        const detect = createDeferred<{ list: DetectedAddress[] }>();
        const token = createDeferred<{ id: string; symbol: string; name: string } | null>();
        mocks.detectAddress.mockReturnValue(detect.promise);
        mocks.searchToken.mockReturnValue(token.promise);

        const client = createQueryClient();
        const { container, queryByTestId } = renderWithClient(client, createPost(`check ${ERC20}`));

        expect(container.firstChild).toBeNull();

        await act(async () => {
            detect.resolve({
                list: [
                    {
                        type: 'eth',
                        chain: 'ethereum',
                        chain_id: '1',
                        address_type: 'contract',
                        contract_type: 'ERC20',
                        contract_info: {
                            attributes: { coingecko_coin_id: 'hrmt' },
                        } as DetectedAddress['contract_info'],
                    },
                ],
            });
            await Promise.resolve();
        });

        await waitFor(() => expect(mocks.searchToken).toHaveBeenCalledTimes(1));
        expect(mocks.searchToken).toHaveBeenCalledWith({ coingecko_id: 'hrmt', address: ERC20 });
        expect(container.firstChild).toBeNull();

        await act(async () => {
            token.resolve({ id: 'hrmt', symbol: 'HRMT', name: 'Hermetic' });
            await Promise.resolve();
        });

        await waitFor(() => expect(queryByTestId('token-card')?.textContent).toBe('HRMT'));
        expect(queryByTestId('embed-indicators')).toBeNull();
        expect(mocks.detectAddress).toHaveBeenCalledTimes(1);
        expect(mocks.searchToken).toHaveBeenCalledTimes(1);
    });

    test('waits for out-of-order multi-embed queries before mounting wrapper or indicators', async () => {
        const detectEoa = createDeferred<{ list: DetectedAddress[] }>();
        const detectToken = createDeferred<{ list: DetectedAddress[] }>();
        const profile = createDeferred<FireflyProfile[]>();
        const token = createDeferred<{ id: string; symbol: string; name: string } | null>();

        mocks.detectAddress.mockImplementation((address: string) =>
            address === EOA ? detectEoa.promise : detectToken.promise,
        );
        mocks.getAllPlatformProfileByIdentity.mockReturnValue(profile.promise);
        mocks.searchToken.mockReturnValue(token.promise);

        const client = createQueryClient();
        const { container, queryByTestId, queryAllByTestId } = renderWithClient(
            client,
            createPost(`wallet ${EOA} and token ${ERC20}`),
        );

        // Second embed resolves completely first — must not flash TokenCard or orphan indicators.
        await act(async () => {
            detectToken.resolve({
                list: [
                    { type: 'eth', chain: 'ethereum', chain_id: '1', address_type: 'contract', contract_type: 'ERC20' },
                ],
            });
            await Promise.resolve();
        });
        await act(async () => {
            token.resolve({ id: 'hrmt', symbol: 'HRMT', name: 'Hermetic' });
            await Promise.resolve();
        });
        expect(container.firstChild).toBeNull();

        // First embed detects as EOA, profile still pending — still must not mount orphan indicators.
        await act(async () => {
            detectEoa.resolve({
                list: [{ type: 'eth', chain: 'ethereum', chain_id: '1', address_type: 'eoa' } as DetectedAddress],
            });
            await Promise.resolve();
        });
        await waitFor(() => expect(mocks.getAllPlatformProfileByIdentity).toHaveBeenCalledTimes(1));
        expect(container.firstChild).toBeNull();

        // First embed profile resolves — mounts once with EOA first and two indicators.
        await act(async () => {
            profile.resolve(createWalletProfiles(EOA, 'very-long-ens-name-for-wallet.eth'));
            await Promise.resolve();
        });

        await waitFor(() => expect(queryByTestId('embed-cards')).not.toBeNull());
        const indicators = queryAllByTestId('embed-indicator');
        expect(indicators).toHaveLength(2);
        expect(indicators[0].getAttribute('data-active')).toBe('true');
        expect(queryByTestId('token-card')).toBeNull();
        expect(container.textContent).toContain('very-long-ens-name-for-wallet.eth');

        fireEvent.click(indicators[1]);
        expect(queryByTestId('token-card')?.textContent).toBe('HRMT');
    });

    test('never renders an indicator bar when the sibling is a retired NFT or missing token', async () => {
        const detectNft = createDeferred<{ list: DetectedAddress[] }>();
        const detectEoa = createDeferred<{ list: DetectedAddress[] }>();
        const profile = createDeferred<FireflyProfile[]>();

        mocks.detectAddress.mockImplementation((address: string) =>
            address === NFT ? detectNft.promise : detectEoa.promise,
        );
        mocks.getAllPlatformProfileByIdentity.mockReturnValue(profile.promise);

        const client = createQueryClient();
        const { container, queryByTestId } = renderWithClient(client, createPost(`nft ${NFT} and ${EOA}`));

        await act(async () => {
            detectNft.resolve({
                list: [
                    {
                        type: 'eth',
                        chain: 'ethereum',
                        chain_id: '1',
                        address_type: 'contract',
                        contract_type: 'ERC721',
                    },
                ],
            });
            detectEoa.resolve({
                list: [{ type: 'eth', chain: 'ethereum', chain_id: '1', address_type: 'eoa' } as DetectedAddress],
            });
            await Promise.resolve();
        });
        expect(container.firstChild).toBeNull();

        await act(async () => {
            profile.resolve(createWalletProfiles(EOA, 'alice.eth'));
            await Promise.resolve();
        });

        await waitFor(() => expect(queryByTestId('embed-cards')).not.toBeNull());
        expect(queryByTestId('embed-indicators')).toBeNull();
        expect(container.textContent).toContain('alice.eth');
    });

    test('never renders an indicator bar when a sibling ERC-20 returns no token', async () => {
        const detectEoa = createDeferred<{ list: DetectedAddress[] }>();
        const detectToken = createDeferred<{ list: DetectedAddress[] }>();
        const profile = createDeferred<FireflyProfile[]>();
        const token = createDeferred<null>();

        mocks.detectAddress.mockImplementation((address: string) =>
            address === EOA ? detectEoa.promise : detectToken.promise,
        );
        mocks.getAllPlatformProfileByIdentity.mockReturnValue(profile.promise);
        mocks.searchToken.mockReturnValue(token.promise);

        const client = createQueryClient();
        const { container, queryByTestId } = renderWithClient(client, createPost(`${EOA} ${ERC20}`));

        await act(async () => {
            detectEoa.resolve({
                list: [{ type: 'eth', chain: 'ethereum', chain_id: '1', address_type: 'eoa' } as DetectedAddress],
            });
            detectToken.resolve({
                list: [
                    { type: 'eth', chain: 'ethereum', chain_id: '1', address_type: 'contract', contract_type: 'ERC20' },
                ],
            });
            profile.resolve(createWalletProfiles(EOA, 'alice.eth'));
            await Promise.resolve();
        });
        expect(container.firstChild).toBeNull();

        await act(async () => {
            token.resolve(null);
            await Promise.resolve();
        });

        await waitFor(() => expect(queryByTestId('embed-cards')).not.toBeNull());
        expect(queryByTestId('embed-indicators')).toBeNull();
        expect(container.textContent).toContain('alice.eth');
    });

    test('waits for pending domain resolution and its wallet profile before mounting sibling address', async () => {
        const ens = createDeferred<string | null>();
        const detectToken = createDeferred<{ list: DetectedAddress[] }>();
        const token = createDeferred<{ id: string; symbol: string; name: string } | null>();
        const domainProfile = createDeferred<FireflyProfile[]>();

        mocks.fetchAddressByEnsName.mockReturnValue(ens.promise);
        mocks.detectAddress.mockReturnValue(detectToken.promise);
        mocks.searchToken.mockReturnValue(token.promise);
        mocks.getAllPlatformProfileByIdentity.mockReturnValue(domainProfile.promise);

        const client = createQueryClient();
        const { container, queryByTestId, queryAllByTestId } = renderWithClient(
            client,
            createPost(`vitalik.eth and ${ERC20}`),
        );

        await act(async () => {
            detectToken.resolve({
                list: [
                    { type: 'eth', chain: 'ethereum', chain_id: '1', address_type: 'contract', contract_type: 'ERC20' },
                ],
            });
            token.resolve({ id: 'hrmt', symbol: 'HRMT', name: 'Hermetic' });
            await Promise.resolve();
        });
        expect(container.firstChild).toBeNull();

        await act(async () => {
            ens.resolve(DOMAIN_ADDR);
            await Promise.resolve();
        });
        await waitFor(() => expect(mocks.getAllPlatformProfileByIdentity).toHaveBeenCalledTimes(1));
        expect(container.firstChild).toBeNull();

        await act(async () => {
            domainProfile.resolve(createWalletProfiles(DOMAIN_ADDR, 'vitalik.eth'));
            await Promise.resolve();
        });

        await waitFor(() => expect(queryAllByTestId('embed-indicator')).toHaveLength(2));
        expect(queryByTestId('embed-cards')?.innerHTML).toContain('min-h-[76px]');
        expect(container.textContent).toContain('vitalik.eth');
        expect(queryByTestId('token-card')).toBeNull();
    });

    test('deduplicates wallet profile query when a domain resolves to the same address as a sibling', async () => {
        mocks.fetchAddressByEnsName.mockResolvedValue(EOA);
        mocks.detectAddress.mockResolvedValue({
            list: [{ type: 'eth', chain: 'ethereum', chain_id: '1', address_type: 'eoa' } as DetectedAddress],
        });
        mocks.getAllPlatformProfileByIdentity.mockResolvedValue(createWalletProfiles(EOA, 'alice.eth'));

        const client = createQueryClient();
        const { queryAllByTestId } = renderWithClient(client, createPost(`alice.eth ${EOA}`));

        await waitFor(() => expect(queryAllByTestId('embed-indicator')).toHaveLength(2));
        expect(mocks.getAllPlatformProfileByIdentity).toHaveBeenCalledTimes(1);
    });

    test('does not stall on a sibling embed retrying after an initial failure', async () => {
        const detectFail = createDeferred<{ list: DetectedAddress[] }>();
        const detectToken = createDeferred<{ list: DetectedAddress[] }>();
        const token = createDeferred<{ id: string; symbol: string; name: string } | null>();

        mocks.detectAddress.mockImplementation((address: string) =>
            address === EOA ? detectFail.promise : detectToken.promise,
        );
        mocks.searchToken.mockReturnValue(token.promise);

        // Long retryDelay ensures the failing query stays pending with failureCount === 1.
        const client = createQueryClient(2, 60_000);
        const { queryByTestId } = renderWithClient(client, createPost(`${EOA} ${ERC20}`));

        await act(async () => {
            detectToken.resolve({
                list: [
                    { type: 'eth', chain: 'ethereum', chain_id: '1', address_type: 'contract', contract_type: 'ERC20' },
                ],
            });
            token.resolve({ id: 'hrmt', symbol: 'HRMT', name: 'Hermetic' });
            await Promise.resolve();
        });
        expect(queryByTestId('embed-cards')).toBeNull();

        await act(async () => {
            detectFail.reject(new Error('transient upstream failure'));
            await Promise.resolve();
        });

        await waitFor(() => expect(queryByTestId('token-card')?.textContent).toBe('HRMT'));
        expect(queryByTestId('embed-indicators')).toBeNull();
        client.clear();
    });

    test('skips leading unknown detect record and applies stable height/truncation classes on WalletCard', async () => {
        mocks.detectAddress.mockResolvedValue({
            list: [
                { type: 'unknown', chain: '', chain_id: '', address_type: 'unknown', contract_type: 'unknown' },
                { type: 'eth', chain: 'ethereum', chain_id: '1', address_type: 'eoa' } as DetectedAddress,
            ],
        });
        mocks.getAllPlatformProfileByIdentity.mockResolvedValue(createWalletProfiles(EOA, 'superlongwalletname.eth'));

        const client = createQueryClient();
        const { container, queryByTestId } = renderWithClient(client, createPost(`send to ${EOA}`));

        await waitFor(() => expect(queryByTestId('embed-cards')).not.toBeNull());
        const wrapper = queryByTestId('embed-cards')!;
        expect(wrapper.innerHTML).toContain('min-h-[76px]');
        const titleLink = Array.from(container.querySelectorAll('a')).find(
            (el) => el.textContent === 'superlongwalletname.eth',
        );
        expect(titleLink?.className).toContain('min-w-0');
        expect(titleLink?.className).toContain('truncate');
        expect(wrapper.innerHTML).toContain('ml-auto flex shrink-0');
    });

    test('shares cache for Twitter smart-tag token refs and mounts only after searchToken resolves', async () => {
        const token = createDeferred<{ id: string; symbol: string; name: string } | null>();
        mocks.searchToken.mockReturnValue(token.promise);

        const client = createQueryClient();
        const { container, queryByTestId } = renderWithClient(
            client,
            createPost(`watch ethereum:${ERC20}`, Source.Twitter),
        );
        expect(container.firstChild).toBeNull();

        await act(async () => {
            token.resolve({ id: 'hrmt', symbol: 'HRMT', name: 'Hermetic' });
            await Promise.resolve();
        });

        await waitFor(() => expect(queryByTestId('token-card')?.textContent).toBe('HRMT'));
        expect(mocks.searchToken).toHaveBeenCalledTimes(1);
    });

    test('clamps activeIndex when available embeds shrink after a cache update', async () => {
        mocks.detectAddress.mockImplementation((address: string) =>
            Promise.resolve({
                list:
                    address === EOA
                        ? [{ type: 'eth', chain: 'ethereum', chain_id: '1', address_type: 'eoa' } as DetectedAddress]
                        : [
                              {
                                  type: 'eth',
                                  chain: 'ethereum',
                                  chain_id: '1',
                                  address_type: 'contract',
                                  contract_type: 'ERC20',
                              },
                          ],
            }),
        );
        mocks.getAllPlatformProfileByIdentity.mockResolvedValue(createWalletProfiles(EOA, 'alice.eth'));
        mocks.searchToken.mockResolvedValue({ id: 'hrmt', symbol: 'HRMT', name: 'Hermetic' });

        const client = createQueryClient();
        const { container, queryAllByTestId, queryByTestId } = renderWithClient(client, createPost(`${EOA} ${ERC20}`));

        await waitFor(() => expect(queryAllByTestId('embed-indicator')).toHaveLength(2));
        fireEvent.click(queryAllByTestId('embed-indicator')[1]);
        expect(queryByTestId('token-card')?.textContent).toBe('HRMT');

        await act(async () => {
            client.setQueryData(['token', { coingecko_id: undefined, address: ERC20 }], null);
            await Promise.resolve();
        });

        await waitFor(() => expect(queryByTestId('embed-indicators')).toBeNull());
        expect(queryByTestId('embed-cards')).not.toBeNull();
        expect(container.textContent).toContain('alice.eth');
    });
});

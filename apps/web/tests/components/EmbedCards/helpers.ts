import { Source } from '@dimensiondev/enums';
import { describe, expect, test, vi } from 'vitest';

import { extractEmbedResources, isAvailableAddress } from '#/components/EmbedCards/helpers.js';
import type { DetectedAddress } from '#/providers/types/Firefly.js';

// Mock to avoid circular dependency (Account -> FireflySession -> BaseSession -> SocialMedia -> Account)
vi.mock('#/providers/firefly/Session.js', () => ({
    FireflySession: class {},
    FireflySessionPayload: {},
    FireflySessionSignature: {},
}));

vi.mock('#/constants/index.js', () => ({
    EMPTY_LIST: [],
}));

describe('extractEmbedResources', () => {
    describe('basic functionality', () => {
        test('should return empty lists for undefined input', () => {
            const result = extractEmbedResources(undefined, undefined);
            expect(result).toEqual({
                ignoredLinks: [],
                links: [],
                addresses: [],
                tokenRefs: [],
                domains: [],
            });
        });

        test('should return empty lists for empty string', () => {
            const result = extractEmbedResources('', undefined);
            expect(result).toEqual({
                ignoredLinks: [],
                links: [],
                addresses: [],
                tokenRefs: [],
                domains: [],
            });
        });
    });

    describe('link extraction', () => {
        test('should extract basic URLs from content', () => {
            const content = 'Check out https://example.com and http://test.org for more info';
            const result = extractEmbedResources(content, undefined);
            expect(result.links).toEqual(['https://example.com', 'http://test.org']);
            expect(result.ignoredLinks).toEqual([]);
        });

        test('should include oembedUrl in links', () => {
            const content = 'Some content';
            const oembedUrl = 'https://oembed.example.com';
            const result = extractEmbedResources(content, oembedUrl);
            expect(result.links).toContain('https://oembed.example.com');
        });

        test('should deduplicate links case-insensitively', () => {
            const content = 'Visit https://EXAMPLE.com and https://example.com for more';
            const result = extractEmbedResources(content, undefined);
            expect(result.links).toEqual(['https://EXAMPLE.com']);
        });

        test('should ignore ENS domains as links', () => {
            const content = 'Check out vitalik.eth website at https://example.com';
            const result = extractEmbedResources(content, undefined);
            expect(result.links).toEqual(['https://example.com']);
            expect(result.domains).toEqual(['vitalik.eth']);
        });

        test('should ignore Lens handles as links', () => {
            const content = 'Follow @lensprotocol.lens on https://example.com';
            const result = extractEmbedResources(content, undefined);
            expect(result.links).toEqual(['https://example.com']);
        });
    });

    describe('ignored links', () => {
        test('should ignore firefly.social links', () => {
            const content = 'Visit https://firefly.social and https://example.com';
            const result = extractEmbedResources(content, undefined);
            expect(result.links).toEqual(['https://example.com']);
            expect(result.ignoredLinks).toEqual(['https://firefly.social']);
        });

        test('should ignore firefly.mask.social links', () => {
            const content = 'Check https://firefly.mask.social and https://example.com';
            const result = extractEmbedResources(content, undefined);
            expect(result.links).toEqual(['https://example.com']);
            expect(result.ignoredLinks).toEqual(['https://firefly.mask.social']);
        });

        test('should ignore warpcast.com links', () => {
            const content = 'See https://warpcast.com and https://example.com';
            const result = extractEmbedResources(content, undefined);
            expect(result.links).toEqual(['https://example.com']);
            expect(result.ignoredLinks).toEqual(['https://warpcast.com']);
        });

        test('should ignore farcaster.xyz links', () => {
            const content = 'Visit https://farcaster.xyz and https://example.com';
            const result = extractEmbedResources(content, undefined);
            expect(result.links).toEqual(['https://example.com']);
            expect(result.ignoredLinks).toEqual(['https://farcaster.xyz']);
        });

        test('should ignore snapshot links', () => {
            const content = 'Check https://snapshot.box and https://snapshot.org and https://snapshot.page';
            const result = extractEmbedResources(content, undefined);
            expect(result.links).toEqual([]);
            expect(result.ignoredLinks).toEqual([
                'https://snapshot.box',
                'https://snapshot.org',
                'https://snapshot.page',
            ]);
        });

        test('should ignore staging environments', () => {
            const content = 'Visit https://staging.firefly.social and https://example.com';
            const result = extractEmbedResources(content, undefined);
            expect(result.links).toEqual(['https://example.com']);
            expect(result.ignoredLinks).toEqual(['https://staging.firefly.social']);
        });

        test('should ignore vercel app links', () => {
            const content = 'Check https://firefly-mask-test-dimension-dev.vercel.app and https://example.com';
            const result = extractEmbedResources(content, undefined);
            expect(result.links).toEqual(['https://example.com']);
            expect(result.ignoredLinks).toEqual(['https://firefly-mask-test-dimension-dev.vercel.app']);
        });

        test('should ignore mask.io links', () => {
            const content = 'Visit https://mask.io and https://example.com';
            const result = extractEmbedResources(content, undefined);
            expect(result.links).toEqual(['https://example.com']);
            expect(result.ignoredLinks).toEqual(['https://mask.io']);
        });

        test('should ignore tako.xyz links', () => {
            const content =
                'Visit https://takocast.xyz/cast/?id=0x1234567890123456789012345678901234567890 and https://example.com';
            const result = extractEmbedResources(content, undefined);
            expect(result.links).toEqual(['https://example.com']);
            expect(result.ignoredLinks).toEqual([
                'https://takocast.xyz/cast/?id=0x1234567890123456789012345678901234567890',
            ]);
        });

        test('should ignore app.tako.so links', () => {
            const content =
                'Visit https://app.tako.so/cast/?id=0x1234567890123456789012345678901234567890 and https://example.com';
            const result = extractEmbedResources(content, undefined);
            expect(result.links).toEqual(['https://example.com']);
            expect(result.ignoredLinks).toEqual([
                'https://app.tako.so/cast/?id=0x1234567890123456789012345678901234567890',
            ]);
        });
    });

    describe('address extraction', () => {
        test('should extract EVM addresses', () => {
            const content = 'Send funds to 0x742d35Cc6634C0532925a3b844Bc9e7595f6E123';
            const result = extractEmbedResources(content, undefined);
            expect(result.addresses).toEqual(['0x742d35Cc6634C0532925a3b844Bc9e7595f6E123']);
        });

        test('should extract Solana addresses', () => {
            const content = 'Send SOL to 7v4w5St5mvVpK7kYLV4DFCcS9c7mFv2bM3jYvVP6h4Rz';
            const result = extractEmbedResources(content, undefined);
            expect(result.addresses).toEqual(['7v4w5St5mvVpK7kYLV4DFCcS9c7mFv2bM3jYvVP6h4Rz']);
        });

        test('should extract multiple addresses', () => {
            const content =
                'ETH: 0x742d35Cc6634C0532925a3b844Bc9e7595f6E123, SOL: 7v4w5St5mvVpK7kYLV4DFCcS9c7mFv2bM3jYvVP6h4Rz';
            const result = extractEmbedResources(content, undefined);
            expect(result.addresses).toEqual([
                '0x742d35Cc6634C0532925a3b844Bc9e7595f6E123',
                '7v4w5St5mvVpK7kYLV4DFCcS9c7mFv2bM3jYvVP6h4Rz',
            ]);
        });

        test('should deduplicate addresses case-insensitively', () => {
            const content = '0x742d35cc6634c0532925a3b844bc9e7595f6e123 and 0x742d35Cc6634C0532925a3b844Bc9e7595f6E123';
            const result = extractEmbedResources(content, undefined);
            expect(result.addresses).toEqual(['0x742d35cc6634c0532925a3b844bc9e7595f6e123']);
        });

        describe('Twitter smart tags', () => {
            const hookr = 'robinhood:0x18e674231a58c239dc7daedcffe15ec3a24cff5c';
            const pump = 'solana:6MQpbiTC2YcogidTmKqMLK82qvE9z5QEm7EP3AEDpump';

            test('a smart-tag-only address yields no embed card (Twitter)', () => {
                const result = extractEmbedResources(`check ${hookr} now`, undefined, Source.Twitter);
                expect(result.addresses).toEqual([]);
            });

            test('a smart-tag-only Solana address yields no embed card (Twitter)', () => {
                const result = extractEmbedResources(`check ${pump} now`, undefined, Source.Twitter);
                expect(result.addresses).toEqual([]);
            });

            test('an address that also appears standalone keeps its embed card', () => {
                const result = extractEmbedResources(
                    `check ${hookr} and send to 0x18e674231a58c239dc7daedcffe15ec3a24cff5c`,
                    undefined,
                    Source.Twitter,
                );
                expect(result.addresses).toEqual(['0x18e674231a58c239dc7daedcffe15ec3a24cff5c']);
            });

            test('non-Twitter sources keep treating the address as standalone', () => {
                expect(extractEmbedResources(`check ${hookr} now`, undefined, Source.Farcaster).addresses).toEqual([
                    '0x18e674231a58c239dc7daedcffe15ec3a24cff5c',
                ]);
                // and so does a sourceless call (existing behavior)
                expect(extractEmbedResources(`check ${hookr} now`, undefined).addresses).toEqual([
                    '0x18e674231a58c239dc7daedcffe15ec3a24cff5c',
                ]);
            });

            test('a CJK-adjacent tag is not a token tag, so its address stays', () => {
                // the markup pass requires whitespace before the slug; parity here
                const result = extractEmbedResources(`今天${hookr}涨了`, undefined, Source.Twitter);
                expect(result.addresses).toEqual(['0x18e674231a58c239dc7daedcffe15ec3a24cff5c']);
            });

            test('an unknown chain slug leaves the address standalone', () => {
                const result = extractEmbedResources(
                    'check bsc:0x18e674231a58c239dc7daedcffe15ec3a24cff5c now',
                    undefined,
                    Source.Twitter,
                );
                expect(result.addresses).toEqual(['0x18e674231a58c239dc7daedcffe15ec3a24cff5c']);
            });

            test('smart tags become token refs with their chain id', () => {
                const result = extractEmbedResources(
                    'check robinhood:0x18e674231a58c239dc7daedcffe15ec3a24cff5c and solana:6MQpbiTC2YcogidTmKqMLK82qvE9z5QEm7EP3AEDpump now',
                    undefined,
                    Source.Twitter,
                );
                expect(result.tokenRefs).toEqual([
                    { address: '0x18e674231a58c239dc7daedcffe15ec3a24cff5c', chainId: 4663 },
                    { address: '6MQpbiTC2YcogidTmKqMLK82qvE9z5QEm7EP3AEDpump', chainId: 101 },
                ]);
            });

            test('token refs are deduplicated case-insensitively', () => {
                const result = extractEmbedResources(
                    'robinhood:0x18E674231A58C239DC7DAEDCFFe15ec3a24cff5c and robinhood:0x18e674231a58c239dc7daedcffe15ec3a24cff5c',
                    undefined,
                    Source.Twitter,
                );
                expect(result.tokenRefs).toEqual([
                    // keeps the first occurrence's casing, like the address path
                    { address: '0x18E674231A58C239DC7DAEDCFFe15ec3a24cff5c', chainId: 4663 },
                ]);
            });

            test('a CJK-adjacent tag yields neither a token ref nor a stripped address', () => {
                const result = extractEmbedResources(
                    `今天robinhood:0x18e674231a58c239dc7daedcffe15ec3a24cff5c涨了`,
                    undefined,
                    Source.Twitter,
                );
                expect(result.tokenRefs).toEqual([]);
                expect(result.addresses).toEqual(['0x18e674231a58c239dc7daedcffe15ec3a24cff5c']);
            });

            test('non-Twitter sources and standalone tags yield no token refs', () => {
                const tag = 'robinhood:0x18e674231a58c239dc7daedcffe15ec3a24cff5c';
                expect(extractEmbedResources(`check ${tag} now`, undefined, Source.Farcaster).tokenRefs).toEqual([]);
                expect(extractEmbedResources(`check ${tag} now`, undefined).tokenRefs).toEqual([]);
            });

            test('native smart tags yield neither a token ref nor an address', () => {
                const result = extractEmbedResources(
                    'stake near:native and optimism:native and avalanche-2:native and dogecoin:native and solana:native and ethereum:native and base:native today',
                    undefined,
                    Source.Twitter,
                );
                expect(result.tokenRefs).toEqual([]);
                expect(result.addresses).toEqual([]);
            });
        });
    });

    describe('domain extraction', () => {
        test('should extract ENS domains', () => {
            const content = 'Contact vitalik.eth for more info';
            const result = extractEmbedResources(content, undefined);
            expect(result.domains).toEqual(['vitalik.eth']);
        });

        test('should extract multiple ENS domains', () => {
            const content = 'Check vitalik.eth and nick.eth domains';
            const result = extractEmbedResources(content, undefined);
            expect(result.domains).toEqual(['vitalik.eth', 'nick.eth']);
        });

        test('should deduplicate domains case-insensitively', () => {
            const content = 'Visit VITALIK.eth and vitalik.eth';
            const result = extractEmbedResources(content, undefined);
            expect(result.domains).toEqual(['VITALIK.eth']);
        });
    });

    describe('complex scenarios', () => {
        test('should handle mixed content with all resource types', () => {
            const content = `
        Check out https://example.com for details.
        Send donations to 0x742d35Cc6634C0532925a3b844Bc9e7595f6E123
        Contact vitalik.eth for questions.
        Also visit https://firefly.social but don't include it.
        Solana address: 7v4w5St5mvVpK7kYLV4DFCcS9c7mFv2bM3jYvVP6h4Rz
      `;
            const oembedUrl = 'https://oembed.test.com';
            const result = extractEmbedResources(content, oembedUrl);

            expect(result.links).toEqual(['https://example.com', 'https://oembed.test.com']);
            expect(result.ignoredLinks).toEqual(['https://firefly.social']);
            expect(result.addresses).toEqual([
                '0x742d35Cc6634C0532925a3b844Bc9e7595f6E123',
                '7v4w5St5mvVpK7kYLV4DFCcS9c7mFv2bM3jYvVP6h4Rz',
            ]);
            expect(result.domains).toEqual(['vitalik.eth']);
        });

        test('should handle malformed URLs gracefully', () => {
            const content = 'Check out https://example.com and some invalid://url and another https://valid.org';
            const result = extractEmbedResources(content, undefined);
            expect(result.links).toEqual(['https://example.com', 'https://valid.org']);
        });

        test('should trim whitespace from extracted resources', () => {
            const content =
                'Visit  https://example.com  and contact  vitalik.eth  at  0x1234567890123456789012345678901234567890 ';
            const result = extractEmbedResources(content, undefined);
            expect(result.links).toEqual(['https://example.com']);
            expect(result.domains).toEqual(['vitalik.eth']);
            expect(result.addresses).toEqual(['0x1234567890123456789012345678901234567890']);
        });
    });
});

describe('isAvailableAddress', () => {
    const base = { chain: 'ethereum', chain_id: '1' };

    test('accepts wallets and known token contracts', () => {
        expect(isAvailableAddress({ ...base, type: 'eth', address_type: 'eoa' } as DetectedAddress)).toBe(true);
        expect(isAvailableAddress({ ...base, type: 'solana', address_type: 'soa' } as DetectedAddress)).toBe(true);
        expect(isAvailableAddress({ ...base, type: 'eth', address_type: 'contract', contract_type: 'ERC20' })).toBe(
            true,
        );
        expect(isAvailableAddress({ ...base, type: 'solana', address_type: 'contract', contract_type: 'token' })).toBe(
            true,
        );
    });

    test('rejects retired NFT collections, unknown contracts, and programs', () => {
        expect(isAvailableAddress({ ...base, type: 'eth', address_type: 'contract', contract_type: 'ERC721' })).toBe(
            false,
        );
        expect(isAvailableAddress({ ...base, type: 'eth', address_type: 'contract', contract_type: 'ERC1155' })).toBe(
            false,
        );
        expect(isAvailableAddress({ ...base, type: 'solana', address_type: 'contract', contract_type: 'nft' })).toBe(
            false,
        );
        expect(isAvailableAddress({ ...base, type: 'eth', address_type: 'contract', contract_type: 'unknown' })).toBe(
            false,
        );
        expect(isAvailableAddress({ ...base, type: 'eth', address_type: 'contract', contract_type: 'program' })).toBe(
            false,
        );
        expect(
            isAvailableAddress({ ...base, type: 'solana', address_type: 'contract', contract_type: 'program' }),
        ).toBe(false);
    });

    // The detect API answers this for base58 addresses it cannot classify, e.g. Tron addresses (FW-8254)
    test('rejects addresses the backend cannot classify', () => {
        expect(isAvailableAddress({ type: 'unknown', address_type: 'unknown' } as DetectedAddress)).toBe(false);
    });
});

import type { AppKitNetwork } from '@reown/appkit/networks';
import { base, baseSepolia, lens, lensTestnet, mainnet, monadTestnet } from 'viem/chains';
import { describe, expect, it } from 'vitest';

import { isSupportedAppKitEvmChain, selectAppKitEvmNetworks } from '#/helpers/appKitNetworks.js';

const networks = [mainnet, base, baseSepolia, lens, lensTestnet, monadTestnet] as AppKitNetwork[];

describe('selectAppKitEvmNetworks', () => {
    it('keeps mainnets', () => {
        const selected = selectAppKitEvmNetworks(networks);
        expect(selected).toContain(mainnet);
        expect(selected).toContain(base);
        expect(selected).toContain(lens);
    });

    it('drops every testnet', () => {
        const selected = selectAppKitEvmNetworks(networks);
        expect(selected).not.toContain(baseSepolia);
        expect(selected).not.toContain(lensTestnet);
        expect(selected).not.toContain(monadTestnet);
        expect(selected).toHaveLength(3);
    });
});

describe('isSupportedAppKitEvmChain', () => {
    it('accepts a chain in the given networks', () => {
        expect(isSupportedAppKitEvmChain([mainnet, base], base.id)).toBe(true);
    });

    it('rejects a chain outside them', () => {
        expect(isSupportedAppKitEvmChain([mainnet, base], baseSepolia.id)).toBe(false);
    });
});

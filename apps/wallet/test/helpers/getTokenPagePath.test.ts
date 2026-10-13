import { ETH_NATIVE_TOKEN_ADDRESS, ETH_ZERO_ADDRESS, SOL_ZERO_ADDRESS } from '@dimensiondev/web3/constants';
import { describe, expect, it } from 'vitest';

import { getTokenPagePath } from '#/helpers/getTokenPagePath.js';

describe('getTokenPagePath', () => {
    it('links contract tokens to the dex route', () => {
        expect(
            getTokenPagePath({
                symbol: 'TITAN',
                chainId: 137,
                address: '0xaaa5b9e6c589642f98a1cda99b9d024b8407285a',
            }),
        ).toBe('/token/dex/137/0xaaa5b9e6c589642f98a1cda99b9d024b8407285a');
    });

    it('links Solana contract tokens to the dex route', () => {
        expect(
            getTokenPagePath({
                symbol: 'BONK',
                chainId: 101,
                address: 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263',
            }),
        ).toBe('/token/dex/101/DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263');
    });

    it.each([ETH_ZERO_ADDRESS, ETH_NATIVE_TOKEN_ADDRESS, SOL_ZERO_ADDRESS, undefined])(
        'keeps the symbol route for native token address %s',
        (address) => {
            expect(getTokenPagePath({ symbol: 'ETH', chainId: 1, address })).toBe('/token/ETH?chainId=1');
        },
    );
});

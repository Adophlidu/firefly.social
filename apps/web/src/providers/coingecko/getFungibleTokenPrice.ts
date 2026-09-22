import { isValidChainIdSolana } from '@dimensiondev/web3/chains/isValidChainIdSolana';
import { isValidAddressEthereum } from '@dimensiondev/web3/utils/isValidAddress';
import { isZeroAddressEthereum, isZeroAddressSolana } from '@dimensiondev/web3/utils/isZeroAddress';

import { getTokenPriceByAddress } from '#/batches/getTokenPriceByAddress.js';
import { getCoinGeckoConstants } from '#/providers/coingecko/getCoinGeckoConstants.js';
import { getTokenPrice } from '#/providers/coingecko/getTokenPrice.js';

export function getFungibleTokenPrice(chainId: number, address: string) {
    const isSolana = isValidChainIdSolana(chainId);
    const { PLATFORM_ID = '', COIN_ID = '' } = isSolana
        ? { PLATFORM_ID: 'solana', COIN_ID: 'solana' }
        : getCoinGeckoConstants(chainId);

    const isNative = isSolana
        ? isZeroAddressSolana(address)
        : isZeroAddressEthereum(address) || !isValidAddressEthereum(address);

    return isNative ? getTokenPrice(COIN_ID) : getTokenPriceByAddress(PLATFORM_ID, address);
}

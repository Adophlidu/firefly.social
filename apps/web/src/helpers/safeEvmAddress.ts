import { InvalidAddressError } from '@dimensiondev/utils/error';
import type { EvmAddress } from '@lens-protocol/client';
import { isAddress } from 'viem';

function isEvmAddress(address: string): address is EvmAddress {
    return isAddress(address, { strict: false });
}

export function safeEvmAddress(address: string): EvmAddress {
    if (!isEvmAddress(address)) throw new InvalidAddressError(address);
    return address;
}

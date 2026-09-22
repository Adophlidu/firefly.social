import { assert } from '@dimensiondev/utils/assert';
import { RED_PACKETS } from '@dimensiondev/web3/chains/redPacket';

export function getRedPacketContractAddress(chainId: number) {
    const address = RED_PACKETS[chainId];
    assert(address, `Red Packet contract not found for chain ID ${chainId}`);

    return address;
}

import { checksumAddress } from 'viem';

import {
    isValidAddress,
    isValidAddressEthereum,
    isValidAddressSolana,
    isValidAddressTron,
    isValidTokenAddressSui,
} from '#/utils/isValidAddress.js';

type Offset = 0 | 2;

type Formatter = (address: string, size?: number, offset?: Offset, strict?: boolean) => string;

export function formatAddress(address: string, size?: number, offset?: Offset, strict = true) {
    if (isValidAddressTron(address)) return formatAddressTron(address, size);
    if (isValidAddressSolana(address, strict)) return formatAddressSolana(address, size, offset, strict);
    if (isValidAddressEthereum(address)) return formatAddressEthereum(address, size, offset);
    if (isValidTokenAddressSui(address)) return formatTokenAddressSui(address);
    return address;
}

/** Compact display for a token contract or similar identifier: chain addresses via {@link formatAddress}, otherwise `head…tail`. */
export function formatTokenAddress(address: string, formatSize = 4, strict = true): string {
    if (isValidAddress(address, strict)) return formatAddress(address, formatSize, undefined, strict);
    return `${address.slice(0, 6)}...${address.slice(-4)}`;
}

export const formatAddressSolana: Formatter = function format(address, size = 0, offset = 0, strict = true) {
    return isValidAddressSolana(address, strict)
        ? size === 0 || size >= 22
            ? address
            : `${address.slice(0, Math.max(0, offset + size))}...${address.slice(-size)}`
        : address;
};

export const formatAddressEthereum: Formatter = function formatEthereumAddress(address: string, size = 0, offset = 2) {
    return isValidAddressEthereum(address)
        ? (() => {
              const address_ = checksumAddress(address);
              if (size === 0 || size >= 20) return address_;
              return `${address_.slice(0, Math.max(0, offset + size))}...${address_.slice(-size)}`;
          })()
        : address;
};

export const formatAddressTron: Formatter = function formatTronAddress(address: string, size = 0) {
    return isValidAddressTron(address) && size > 0 && size < 17
        ? `${address.slice(0, size)}...${address.slice(-size)}`
        : address;
};

export function formatTokenAddressSui(address: string): string {
    if (!isValidTokenAddressSui(address)) return address;

    const parts = address.split('::');
    if (parts.length !== 3) return address;

    const [packageId, moduleName, structName] = parts;

    const packageIdWithoutZeros = packageId.replace(/^0x0+/, '0x');

    return `${packageIdWithoutZeros}::${moduleName}::${structName}`;
}

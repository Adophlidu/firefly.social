import { isSameEthereumAddress } from '@dimensiondev/web3/utils/isSameAddress';
import { isValidAddressEthereum } from '@dimensiondev/web3/utils/isValidAddress';

import { LENS_GLOBAL_NAMESPACE } from '#/constants/lens.js';

/**
 * True for a valid Lens username namespace address other than the global `lens/` one.
 * An empty or malformed namespace counts as the global one.
 */
export function isCustomLensNamespace(namespace?: string | null): namespace is string {
    return !!namespace && isValidAddressEthereum(namespace) && !isSameEthereumAddress(namespace, LENS_GLOBAL_NAMESPACE);
}

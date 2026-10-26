import { isValidAddressEthereum } from '@dimensiondev/web3/utils/isValidAddress';

import { isCustomLensNamespace } from '#/helpers/isCustomLensNamespace.js';

// Lens local names only allow [a-z0-9_-], so `:` never appears in a real handle.
const SEPARATOR = ':';

/**
 * The internal `[id]` route param for a Lens profile. The public URL carries a custom namespace
 * as `?namespace=<address>`; the proxy folds it into the path so layouts and cached loaders,
 * which only see route params, resolve (and cache) the right account.
 */
export function formatLensRouteId(handle: string, namespace?: string | null) {
    return isCustomLensNamespace(namespace) ? `${handle}${SEPARATOR}${namespace}` : handle;
}

export function parseLensRouteId(id: string): { handle: string; namespace?: string } {
    // Route params may arrive with `:` still percent-encoded.
    const decoded = id.replaceAll(/%3A/giu, SEPARATOR);
    const index = decoded.lastIndexOf(SEPARATOR);
    if (index === -1) return { handle: decoded };

    const handle = decoded.slice(0, index);
    const namespace = decoded.slice(index + 1);
    if (!handle || !isValidAddressEthereum(namespace)) return { handle: decoded };
    return isCustomLensNamespace(namespace) ? { handle, namespace } : { handle };
}

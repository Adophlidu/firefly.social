import { resolveLtp1AssetAddress, resolveLtp1EvmChainId } from '#/helpers/ltp1/assets.js';
import { resolveLtp1EvmNativeAsset, resolveLtp1EvmNativeChainId } from '#/helpers/ltp1/interop.js';
import { useTokenInfo } from '#/hooks/useTokenInfo.js';

/**
 * The real symbol of a swap Take's asset, looked up by chain + address (natives
 * from the chain metadata) rather than read from the author-written context:
 * a string once resolved, `undefined` while loading, `null` when it cannot be.
 */
export function useTakeSwapAssetSymbol(assetId: string): string | null | undefined {
    const nativeChainId = resolveLtp1EvmNativeChainId(assetId);
    const chainId = resolveLtp1EvmChainId(assetId);
    const address = resolveLtp1AssetAddress(assetId);
    const canLookUp = !nativeChainId && !!chainId && !!address;

    const { data, isPending, isError } = useTokenInfo({ address: address ?? '', chain_id: chainId ?? 0 }, canLookUp);

    if (nativeChainId) return resolveLtp1EvmNativeAsset(nativeChainId)?.symbol ?? null;
    if (!canLookUp || isError) return null;
    if (isPending) return undefined;
    return data?.symbol || null;
}
